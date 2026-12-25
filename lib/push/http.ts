/** Handler HTTP /api/push/* yang bisa dites tanpa Next. */
import type { Db } from "@/lib/db/sql";
import { clientIp } from "@/lib/checkout/http";
import { throttle } from "@/lib/checkout/orders";
import { countPopup, isPopupEvent } from "./popup";
import { isPushEndpoint, parseSubscription, saveSubscription } from "./subscriptions";

const json = (body: Record<string, unknown>, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const MAX_BODY = 4096;

/** Browser mengirim Origin di setiap POST; situs lain tidak boleh mendaftarkan langganan atas nama toko ini. */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === (req.headers.get("host") ?? new URL(req.url).host);
  } catch {
    return false;
  }
}

/** Baca body paling banyak `max` byte, berapa pun Content-Length yang diakui pengirim. */
export async function readLimited(req: Request, max: number): Promise<string | null> {
  if (!req.body) return "";
  const reader = req.body.getReader();
  const parts: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) { await reader.cancel(); return null; }
    parts.push(value);
  }
  return Buffer.concat(parts).toString("utf8");
}

export async function pushSubscribe(req: Request, ctx: { db: Db; site: string }): Promise<Response> {
  if (!sameOrigin(req)) return json({ success: false, message: "Permintaan ditolak." }, 403);
  try {
    if (!(await throttle(ctx.db, "push-sub", clientIp(req), 20, 600))) return json({ success: false, message: "Terlalu banyak percobaan. Coba lagi 10 menit lagi." }, 429);
    const text = await readLimited(req, MAX_BODY);
    if (text === null) return json({ success: false, message: "Data terlalu besar." }, 413);
    let b: { subscription?: unknown; old_endpoint?: unknown } | null = null;
    try { b = JSON.parse(text); } catch { /* ditolak di bawah */ }
    const target = parseSubscription(b?.subscription);
    if (!target) return json({ success: false, message: "Data langganan tidak valid." }, 400);
    await saveSubscription(ctx.db, ctx.site, target, isPushEndpoint(b?.old_endpoint) ? b.old_endpoint : undefined);
    return json({ success: true });
  } catch (e) {
    console.error("push subscribe gagal:", e);
    return json({ success: false, message: "Notifikasi belum bisa diaktifkan. Coba lagi nanti." }, 500);
  }
}

/** Hitung tampil/klik/tutup sebuah pop-up. Tidak ada data pengunjung yang disimpan. */
export async function popupEvent(req: Request, ctx: { db: Db; site: string }): Promise<Response> {
  if (!sameOrigin(req)) return json({ success: false }, 403);
  try {
    if (!(await throttle(ctx.db, "popup-ev", clientIp(req), 120, 600))) return json({ success: false }, 429);
    const text = await readLimited(req, 200);
    let b: { id?: unknown; e?: unknown } | null = null;
    try { b = JSON.parse(text ?? ""); } catch { /* ditolak di bawah */ }
    if (!b || !Number.isSafeInteger(b.id) || (b.id as number) < 1 || !isPopupEvent(b.e)) return json({ success: false }, 400);
    await countPopup(ctx.db, ctx.site, b.id as number, b.e);
    return json({ success: true });
  } catch (e) {
    console.error("hitungan pop-up gagal:", e);
    return json({ success: false }, 500);
  }
}
