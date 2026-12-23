/** Handler HTTP /api/checkout/* yang bisa dites tanpa Next (deps disuntik). Bentuk JSON sama dengan REST plugin. */
import { sessionCustomer } from "@/lib/customer/account";
import { readCookie } from "@/lib/customer/http";
import type { Db } from "@/lib/db/sql";
import { saveLead } from "./leads";
import { throttle } from "./orders";
import { buildLines, normalizePhone, packageFromLines } from "./pricing";
import { checkVoucherCode, handleLincahWebhook, handleMidtransNotify, orderStatus, placeOrder, type CheckoutDeps, type Reply } from "./service";
import { districtLabel, getRates, rememberDistricts, ShippingError } from "./shipping";

export interface HttpCtx { db: Db; deps: () => Promise<CheckoutDeps> }

const json = (r: Reply) => Response.json(r.body, { status: r.status, headers: { "Cache-Control": "no-store" } });
const fail = (message: string, status = 400) => json({ status, body: { success: false, message } });

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for") ?? "";
  return (fwd.split(",")[0] || req.headers.get("x-real-ip") || "0.0.0.0").trim().slice(0, 64);
}

const TOO_MANY = "Terlalu banyak permintaan, coba lagi sebentar.";

async function body(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const b = await req.json();
    return b && typeof b === "object" && !Array.isArray(b) ? (b as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export async function districts(req: Request, ctx: HttpCtx): Promise<Response> {
  if (!(await throttle(ctx.db, "dist", clientIp(req), 120, 600))) return fail(TOO_MANY, 429);
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 100);
  const d = await ctx.deps();
  try {
    const list = await d.shipping.searchDistricts(q);
    await rememberDistricts(ctx.db, d.settings.shipping_provider, list);
    return json({ status: 200, body: { success: true, data: list } });
  } catch (e) {
    const detail = e instanceof ShippingError ? ` (${e.message})` : "";
    return fail(`Gagal mencari kecamatan. Coba lagi.${detail}`, 502);
  }
}

export async function rates(req: Request, ctx: HttpCtx): Promise<Response> {
  if (!(await throttle(ctx.db, "rates", clientIp(req), 60, 600))) return fail(TOO_MANY, 429);
  const b = await body(req);
  if (!b) return fail("Permintaan tidak valid.");
  const d = await ctx.deps();
  const district = String(b.district_code ?? "").trim().slice(0, 30);
  // Label dari server (hasil pencarian) bila ada; dipakai untuk estimasi wilayah jauh.
  const label = (await districtLabel(ctx.db, d.settings.shipping_provider, district)) ?? String(b.district_label ?? "").trim().slice(0, 255);
  const lines = buildLines(d.products, b.items);
  if (!district || !lines.length) return fail("Pilih produk dan kecamatan tujuan dulu.");
  const pkg = packageFromLines(lines, d.settings.lincah_dimension_unit);
  try {
    const list = await getRates(d.shipping, d.settings, district, pkg, label);
    if (!list.length) return fail("Belum ada kurir yang melayani alamat ini.", 404);
    return json({ status: 200, body: { success: true, data: list, weight_grams: pkg.weight_grams } });
  } catch (e) {
    return fail(`Gagal mengambil ongkir: ${e instanceof ShippingError ? e.message : "coba lagi"}`, 502);
  }
}

export async function order(req: Request, ctx: HttpCtx): Promise<Response> {
  // Banyak pembeli seluler berbagi satu IP: batas per IP longgar, ditambah batas per nomor WhatsApp.
  if (!(await throttle(ctx.db, "order", clientIp(req), 60, 600))) return fail("Terlalu banyak percobaan order. Coba lagi 10 menit lagi.", 429);
  const b = await body(req);
  if (!b) return fail("Permintaan tidak valid.");
  const phone = normalizePhone(b.phone);
  if (/^08\d{7,12}$/.test(phone) && !(await throttle(ctx.db, "order-wa", phone, 8, 600))) {
    return fail("Terlalu banyak pesanan dari nomor WhatsApp ini. Coba lagi 10 menit lagi.", 429);
  }
  // Tukar poin memakai akun pelanggan yang sedang masuk (cookie sesi /akun), bukan nomor yang diketik di form.
  const who = b.redeem_points ? await sessionCustomer(ctx.db, readCookie(req)).catch(() => null) : null;
  return json(await placeOrder(await ctx.deps(), b, { ip: clientIp(req), ua: req.headers.get("user-agent") ?? "", customerPhone: who?.phone }));
}

/** Simpan otomatis formulir checkout (calon pembeli). Selalu 200 kecuali batas/permintaan rusak: pembeli tidak melihat hasilnya. */
export async function lead(req: Request, ctx: HttpCtx): Promise<Response> {
  if (!(await throttle(ctx.db, "lead", clientIp(req), 60, 600))) return fail(TOO_MANY, 429);
  const b = await body(req);
  if (!b) return fail("Permintaan tidak valid.");
  const d = await ctx.deps();
  const r = await saveLead(ctx.db, d.products, b, { ip: clientIp(req), ua: req.headers.get("user-agent") ?? "", store: d.site?.id });
  return json({ status: 200, body: { success: true, saved: r.saved } });
}

/** Cek kode voucher (tombol Pakai). Dibatasi per IP agar kode tidak bisa ditebak-tebak. */
export async function voucher(req: Request, ctx: HttpCtx): Promise<Response> {
  if (!(await throttle(ctx.db, "voucher", clientIp(req), 20, 600))) return fail("Terlalu banyak percobaan kode. Coba lagi 10 menit lagi.", 429);
  const b = await body(req);
  if (!b) return fail("Permintaan tidak valid.");
  return json(checkVoucherCode(await ctx.deps(), b.code));
}

export async function status(req: Request, ctx: HttpCtx): Promise<Response> {
  if (!(await throttle(ctx.db, "status", clientIp(req), 240, 600))) return fail(TOO_MANY, 429);
  return json(await orderStatus(await ctx.deps(), new URL(req.url).searchParams.get("code") ?? ""));
}

export async function midtransNotify(req: Request, ctx: HttpCtx): Promise<Response> {
  return json(await handleMidtransNotify(await ctx.deps(), await body(req)));
}

/** Secret dari header x-lincah-webhook-secret / x-webhook-secret / Bearer / ?secret (sama dengan plugin). */
export function lincahSecret(req: Request): string {
  const h = req.headers;
  const auth = h.get("authorization") ?? "";
  return h.get("x-lincah-webhook-secret") || h.get("x-webhook-secret")
    || (/^bearer /i.test(auth) ? auth.slice(7).trim() : "")
    || new URL(req.url).searchParams.get("secret") || "";
}

export async function lincahWebhook(req: Request, ctx: HttpCtx): Promise<Response> {
  return json(await handleLincahWebhook(await ctx.deps(), await body(req), lincahSecret(req)));
}
