/** Handler HTTP /api/chat/* yang bisa dites tanpa Next. */
import type { Db } from "@/lib/db/sql";
import { clientIp } from "@/lib/checkout/http";
import { throttle } from "@/lib/checkout/orders";
import { ChatError, customerMessages, customerSend, startThread } from "./store";

export interface ChatCtx { db: Db; site: string }

const json = (body: Record<string, unknown>, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const fail = (e: unknown) => e instanceof ChatError ? json({ success: false, message: e.message }, e.status) : json({ success: false, message: "Terjadi kesalahan. Coba lagi." }, 500);
const TOO_MANY = json.bind(null, { success: false, message: "Terlalu banyak pesan. Tunggu sebentar lalu coba lagi." }, 429);

async function body(req: Request): Promise<Record<string, unknown>> {
  try {
    const b = await req.json();
    return b && typeof b === "object" && !Array.isArray(b) ? b : {};
  } catch {
    return {};
  }
}

export async function chatStart(req: Request, ctx: ChatCtx): Promise<Response> {
  if (!(await throttle(ctx.db, "chat-start", clientIp(req), 10, 600))) return TOO_MANY();
  try {
    const b = await body(req);
    return json({ success: true, ...(await startThread(ctx.db, { name: b.name, phone: b.phone }, ctx.site)) });
  } catch (e) {
    return fail(e);
  }
}

export async function chatSend(req: Request, ctx: ChatCtx): Promise<Response> {
  if (!(await throttle(ctx.db, "chat-send", clientIp(req), 30, 600))) return TOO_MANY();
  try {
    const b = await body(req);
    return json({ success: true, message: await customerSend(ctx.db, b.token, { text: b.text, product: b.product }) });
  } catch (e) {
    return fail(e);
  }
}

export async function chatMessages(req: Request, ctx: ChatCtx): Promise<Response> {
  // Dicek tiap ~3 detik selama panel chat terbuka: batas longgar.
  if (!(await throttle(ctx.db, "chat-poll", clientIp(req), 600, 600))) return TOO_MANY();
  const q = new URL(req.url).searchParams;
  try {
    return json({ success: true, ...(await customerMessages(ctx.db, q.get("token"), Number(q.get("after") ?? 0))) });
  } catch (e) {
    return fail(e);
  }
}
