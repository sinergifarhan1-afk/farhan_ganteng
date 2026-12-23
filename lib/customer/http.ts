/** API halaman akun pelanggan (/api/akun/*). Sesi di cookie httpOnly rg_akun. */
import type { Db } from "@/lib/db/sql";
import { changePassword, customerOrders, login, logout, sessionCustomer, redeemSetupLink, updateProfile } from "./account";
import { trackHistory } from "./view";

export const COOKIE = "rg_akun";
const MAX_AGE = 30 * 86400;

export interface AkunCtx {
  db: Db;
  store: string;
  now?: () => Date;
  /** Riwayat resi dari Lincah (id order Lincah). */
  track?: (lincahId: string) => Promise<unknown>;
}

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });

export function readCookie(req: Request, name = COOKIE): string {
  const m = (req.headers.get("cookie") ?? "").split(/;\s*/).find((c) => c.startsWith(name + "="));
  return m ? decodeURIComponent(m.slice(name.length + 1)) : "";
}
const setCookie = (v: string, age: number) => `${COOKIE}=${encodeURIComponent(v)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`;

// Batas percobaan login: per IP dan per nomor, 10 kali / 15 menit.
const tries = new Map<string, { n: number; at: number }>();
function allow(key: string, now: number, limit = 10, windowMs = 15 * 60000): boolean {
  const t = tries.get(key);
  if (!t || now - t.at > windowMs) { tries.set(key, { n: 1, at: now }); return true; }
  t.n++;
  return t.n <= limit;
}
export function resetAkunMemory() { tries.clear(); }
const ipOf = (req: Request) => (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "local";

async function body(req: Request): Promise<Record<string, unknown>> {
  try { const b = await req.json(); return b && typeof b === "object" ? b as Record<string, unknown> : {}; } catch { return {}; }
}

export async function loginHandler(req: Request, ctx: AkunCtx): Promise<Response> {
  const now = (ctx.now ?? (() => new Date()))();
  const b = await body(req);
  const phone = String(b.phone ?? "").replace(/\D/g, "").slice(-12);
  if (!allow("ip:" + ipOf(req), now.getTime(), 30) || !allow("ph:" + phone, now.getTime())) {
    return json({ message: "Terlalu banyak percobaan. Coba lagi 15 menit lagi." }, 429);
  }
  const s = await login(ctx.db, ctx.store, String(b.phone ?? ""), String(b.password ?? ""), now);
  if (!s) return json({ message: "Nomor WhatsApp atau password salah." }, 401);
  return json({ ok: true }, 200, { "Set-Cookie": setCookie(s.token, MAX_AGE) });
}

export async function logoutHandler(req: Request, ctx: AkunCtx): Promise<Response> {
  await logout(ctx.db, readCookie(req));
  return json({ ok: true }, 200, { "Set-Cookie": setCookie("", 0) });
}

export async function passwordHandler(req: Request, ctx: AkunCtx): Promise<Response> {
  const c = await sessionCustomer(ctx.db, readCookie(req), (ctx.now ?? (() => new Date()))());
  if (!c) return json({ message: "Sesi berakhir. Silakan masuk lagi." }, 401);
  const b = await body(req);
  try {
    await changePassword(ctx.db, c.id, String(b.old ?? ""), String(b.new ?? ""));
  } catch (e) {
    return json({ message: e instanceof Error ? e.message : "Gagal mengganti password." }, 400);
  }
  return json({ ok: true, message: "Password diganti." });
}

export async function profileHandler(req: Request, ctx: AkunCtx): Promise<Response> {
  const c = await sessionCustomer(ctx.db, readCookie(req), (ctx.now ?? (() => new Date()))());
  if (!c) return json({ message: "Sesi berakhir. Silakan masuk lagi." }, 401);
  const b = await body(req);
  try {
    return json({ ok: true, message: "Profil disimpan.", ...(await updateProfile(ctx.db, c.id, { name: b.name, email: b.email })) });
  } catch (e) {
    return json({ message: e instanceof Error ? e.message : "Gagal menyimpan profil." }, 400);
  }
}

/** Riwayat perjalanan paket: hanya untuk pesanan milik pelanggan yang login. */
export async function trackHandler(req: Request, ctx: AkunCtx): Promise<Response> {
  const c = await sessionCustomer(ctx.db, readCookie(req), (ctx.now ?? (() => new Date()))());
  if (!c) return json({ message: "Sesi berakhir. Silakan masuk lagi." }, 401);
  const code = new URL(req.url).searchParams.get("order") ?? "";
  const o = (await customerOrders(ctx.db, ctx.store, c.phone)).find((x) => x.order_code === code);
  if (!o) return json({ message: "Pesanan tidak ditemukan." }, 404);
  if (!o.lincah_order_id || !ctx.track) return json({ resi: o.resi, courier: o.courier_label, history: [] });
  try {
    return json({ resi: o.resi, courier: o.courier_label, history: trackHistory(await ctx.track(o.lincah_order_id)).slice(0, 40) });
  } catch {
    return json({ resi: o.resi, courier: o.courier_label, history: [], message: "Riwayat dari kurir belum bisa diambil. Coba lagi nanti." });
  }
}

/** Buat password dari link WhatsApp (sekali pakai), lalu langsung masuk. */
export async function setupHandler(req: Request, ctx: AkunCtx): Promise<Response> {
  const now = (ctx.now ?? (() => new Date()))();
  if (!allow("setup:" + ipOf(req), now.getTime(), 20)) return json({ message: "Terlalu banyak percobaan. Coba lagi 15 menit lagi." }, 429);
  const b = await body(req);
  try {
    const s = await redeemSetupLink(ctx.db, String(b.token ?? ""), String(b.password ?? ""), now);
    return json({ ok: true }, 200, { "Set-Cookie": setCookie(s.token, MAX_AGE) });
  } catch (e) {
    return json({ message: e instanceof Error ? e.message : "Gagal menyimpan password." }, 400);
  }
}
