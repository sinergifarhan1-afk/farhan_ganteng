/**
 * Alur order checkout: buat order, status untuk halaman terima kasih, tandai lunas, kirim ke Lincah,
 * dan webhook. Port dari RGC_Rest + RGC_Orders (plugin Reglow Checkout 1.14.0).
 */
import { ensurePointsTable, pointBalance, redeemPointsIn } from "@/lib/customer/points";
import { codBlocked, provinceOf } from "./region";
import { timingSafeEqual } from "node:crypto";
import type { Db } from "@/lib/db/sql";
import type { CheckoutSecrets, CheckoutSettings } from "./config";
import { enabledMethods, mapStatus, PAY_METHODS, VA_METHODS, verifySignature, type MidtransClient } from "./midtrans";
import {
  addLog, cacheClaim, createOrder, getOrder, getOrderByCode, getOrderByLincah, newOrderCode, savePaymentInfo, setPaymentStatusUnlessPaid, updateOrder, type OrderRow,
} from "./orders";
import {
  buildLines, codeVoucher, normalizePhone, packageFromLines, pricing, productKey, productVouchers, shipVouchers, type CheckoutProduct, type Line,
} from "./pricing";
import { markLeadsOrdered } from "./leads";
import { ensureStockColumn, releaseExpiredHolds, reserveStock, retakeStock, saveHold } from "./stock";
import { districtLabel, getRates } from "./shipping";
import type { LincahClient } from "./shipping/lincah";
import type { ShippingProvider } from "./shipping/types";
import { sendEvent, type MetaEvent } from "@/lib/meta/capi";
import { safeTiktokPixels } from "@/lib/track/tiktok-pixels";
import { sendTiktokOrderEvent } from "@/lib/track/tiktok-order";
import { safePixels, type Pixel } from "@/lib/meta/pixels";
import { purchasePixelKeys } from "@/lib/meta/purchase-target";
import { sendAccessWebhook } from "@/lib/customer/auto-access";
import { scsActive, sendToScs, sweepScs, type ScsDeps } from "@/lib/scs/push";
import { STORES, type StoreDef } from "@/lib/store/site";

export interface CheckoutDeps {
  db: Db;
  now: () => Date;
  settings: CheckoutSettings;
  /** Pengaturan toko (voucher). */
  store: { vouchers?: unknown };
  secrets: CheckoutSecrets;
  products: Record<string, CheckoutProduct>;
  shipping: ShippingProvider;
  midtrans: MidtransClient;
  lincah?: Pick<LincahClient, "createShipment" | "track">;
  /** Meta Pixel terdaftar (dengan token, hanya server). */
  pixels?: Pixel[];
  /** Jalankan setelah respons dikirim (next/server `after`). Tanpa ini, CAPI tidak dikirim. */
  defer?: (fn: () => Promise<void>) => void;
  capiFetch?: typeof fetch;
  /** Stok berubah (pesanan dibuat/gagal): segarkan cache halaman toko. */
  onStockChange?: () => void;
  /** Toko deploy ini (awalan kode order, store_id). Kosong = reglowindonesia.com. */
  site?: StoreDef;
}

/** Jadwalkan event CAPI setelah respons; membaca order terbaru saat dikirim. */
/** WhatsApp otomatis ke pembeli (terima kasih + link pantau pesanan) lewat n8n, sekali per order. */
function queueAccess(d: CheckoutDeps, orderId: number): void {
  const hook = d.secrets.waAccess;
  if (!d.defer || !hook?.url || !hook.secret) return;
  d.defer(async () => { await sendAccessWebhook({ db: d.db, fetch: d.capiFetch, now: d.now, siteUrl: d.secrets.siteUrl, hook }, orderId); });
}

export const scsDeps = (d: CheckoutDeps): ScsDeps => ({
  db: d.db, now: d.now, fetch: d.capiFetch, apiKey: d.secrets.scsKey ?? "", since: d.settings.scs_since, site: d.site,
});

/** Order closing masuk ke SCS setelah respons ke pembeli; sekalian mengulang beberapa yang sempat gagal. */
function queueScs(d: CheckoutDeps, orderId: number): void {
  const s = scsDeps(d);
  if (!d.defer || !scsActive(s)) return;
  d.defer(async () => {
    try {
      if (await sendToScs(s, orderId) === "sent") await sweepScs(s, 3);
    } catch (e) {
      console.error("Kirim ke SCS gagal:", e instanceof Error ? e.message : e);
    }
  });
}

function queueCapi(d: CheckoutDeps, orderId: number, events: MetaEvent[]): void {
  if (!d.defer) return;
  d.defer(async () => {
    const o = await getOrder(d.db, orderId);
    if (!o) return;
    // Order dari toko lain (database sama, mis. notifikasi Midtrans masuk ke deploy lain): pakai Pixel toko asal order.
    const own = (d.site ?? STORES.reglow).id;
    const site = { id: String(o.store_id ?? own) };
    const pixels = site.id === own ? (d.pixels ?? []) : await safePixels(d.db, site);
    const tiktok = await safeTiktokPixels(d.db, site);
    for (const e of events) {
      if (pixels.length) await sendEvent({ db: d.db, fetch: d.capiFetch, now: d.now, siteUrl: d.secrets.siteUrl, pixels }, e, o);
      if (tiktok.length) await sendTiktokOrderEvent({ db: d.db, fetch: d.capiFetch, now: d.now, siteUrl: d.secrets.siteUrl, pixels: tiktok }, e, o);
    }
  });
}

export interface Reply { status: number; body: Record<string, unknown> }

const ok = (body: Record<string, unknown>): Reply => ({ status: 200, body: { success: true, ...body } });
const fail = (message: string, status = 400): Reply => ({ status, body: { success: false, message } });

export const rupiah = (n: number) => "Rp" + Math.round(Number(n) || 0).toLocaleString("id-ID").replace(/,/g, ".");

const str = (v: unknown, max = 1000) => String(v ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, max);
const oneLine = (v: unknown, max: number) => str(v, max).replace(/\s+/g, " ");
const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

/** Pembeli boleh melepas voucher (tidak bisa menambah): default terpasang. */
const keepVoucher = (v: unknown) => !(v === false || v === 0 || v === "0" || v === "false");

const midtransReady = (s: CheckoutSecrets) => !!s.midtrans.serverKey && !!s.midtrans.clientKey;

/** Saldo poin berubah di antara pengecekan dan pembuatan order (mis. dua tab): batalkan transaksi. */
class PointsShort extends Error {}

export async function placeOrder(d: CheckoutDeps, input: Record<string, unknown>, client: { ip: string; ua: string; customerPhone?: string } = { ip: "", ua: "" }): Promise<Reply> {
  if (str(input.website) !== "") return fail("Permintaan ditolak.");

  const name = oneLine(input.name, 100);
  const phone = normalizePhone(input.phone);
  const emailRaw = str(input.email, 100);
  const email = isEmail(emailRaw) ? emailRaw : "";
  const address = str(input.address, 500);
  const district = oneLine(input.district_code, 30);
  const note = str(input.note, 500);
  const rateKey = oneLine(input.rate_key, 100).toLowerCase();
  let method = oneLine(input.payment_method, 40).toLowerCase();
  const isCod = method === "cod" && d.settings.cod_enabled;
  if (!isCod && method !== "" && !enabledMethods(d.settings)[method]) method = "";
  if (!isCod && !midtransReady(d.secrets)) return fail("Pembayaran belum dikonfigurasi.", 503);

  const lines = buildLines(d.products, input.items);
  const changed = cartChanges(d.products, input.items, lines);
  const errors: string[] = [];
  if (Array.from(name).length < 2) errors.push("Nama wajib diisi.");
  if (!/^08\d{7,12}$/.test(phone)) errors.push("Nomor WhatsApp tidak valid.");
  if (Array.from(address).length < 10) errors.push("Alamat lengkap minimal 10 karakter.");
  if (!district) errors.push("Pilih kecamatan tujuan.");
  if (!lines.length) errors.push("Pilih minimal 1 produk.");
  if (!rateKey) errors.push("Pilih kurir pengiriman.");
  if (errors.length) return fail(errors.join(" "));

  // Harga, stok, atau ketersediaan berubah sejak pembeli membuka checkout: jangan buat pesanan diam-diam.
  if (changed.length) {
    return {
      status: 409,
      body: {
        success: false, code: "cart_changed", changes: changed,
        message: "Ada perubahan pada pesananmu: " + changed.map((c) => c.text).join("; ") + ". Periksa lagi lalu tekan Buat Pesanan untuk melanjutkan.",
      },
    };
  }

  // Klik ulang "Buat Pesanan" (mis. jendela pembayaran gagal terbuka): pakai pesanan yang sudah dibuat.
  const attempt = oneLine(input.attempt, 64);
  if (attempt) {
    const again = await replayAttempt(d, attempt, phone);
    if (again) return again;
  }

  // Kode kecamatan harus pernah muncul di hasil pencarian server; labelnya diambil dari sana.
  const label = await districtLabel(d.db, d.settings.shipping_provider, district);
  if (label === null) return fail("Kecamatan tidak dikenal. Pilih ulang kecamatan dari daftar.");
  if (isCod && codBlocked(label, d.settings.cod_blocked_provinces ?? [])) {
    return {
      status: 409,
      body: { success: false, code: "cod_unavailable", message: `COD belum tersedia untuk wilayah ${provinceOf(label)}. Silakan pilih pembayaran transfer.` },
    };
  }

  // Ongkir dihitung ulang di server lalu dicocokkan dengan pilihan pembeli.
  const pkg = packageFromLines(lines, d.settings.lincah_dimension_unit);
  let rates;
  try {
    rates = await getRates(d.shipping, d.settings, district, pkg, label);
  } catch {
    return fail("Gagal memverifikasi ongkir. Coba lagi.", 502);
  }
  const rate = rates.find((r) => r.key === rateKey);
  if (!rate) return fail("Pilihan kurir sudah tidak tersedia. Silakan pilih ulang.", 409);

  const items = lines.map((l) => ({ id: l.product.id, name: l.product.name, price: l.product.price, qty: l.qty, weight: l.product.weight, ...(l.product.sku ? { sku: l.product.sku } : {}) }));
  const subtotal = items.reduce((n, i) => n + i.price * i.qty, 0);
  const now = d.now();
  // Kode voucher dari baris Voucher Toko: harus valid; kalau tidak, pembeli diberi tahu (bukan diam-diam tanpa potongan).
  const codeRaw = oneLine(input.voucher_code, 40);
  const code = codeRaw ? codeVoucher(d.store, now, codeRaw) : null;
  if (code && !code.ok) return { status: 409, body: { success: false, code: "voucher_invalid", message: code.message } };
  // Tukar poin: seluruh harga produk dibayar poin akun yang sedang masuk; voucher tidak dipakai; ongkir & biaya tetap dibayar.
  const redeem = input.redeem_points === true || input.redeem_points === "1" || input.redeem_points === 1;
  if (redeem) {
    if (!d.settings.points_since) return fail("Penukaran poin belum dibuka.", 409);
    if (!client.customerPhone) return fail("Masuk ke akunmu dulu untuk menukar poin.", 401);
    await ensurePointsTable(d.db);
    const balance = await pointBalance(d.db, (d.site ?? STORES.reglow).id, client.customerPhone);
    if (balance < subtotal) return { status: 409, body: { success: false, code: "points_insufficient", message: `Poinmu ${balance.toLocaleString("id-ID")}, butuh ${subtotal.toLocaleString("id-ID")} poin.` } };
  }
  const price = pricing({
    subtotal, shipping: rate.cost, isCod,
    useProd: !redeem && keepVoucher(input.use_voucher_product), useShip: !redeem && keepVoucher(input.use_voucher_shipping),
    vouchers: productVouchers(d.store, now), ship: shipVouchers(d.store, now), feePercent: d.settings.service_fee_percent, otherFee: d.settings.other_fee,
    code: !redeem && code?.ok ? code.voucher : null,
    pointsUsed: redeem ? subtotal : 0,
  });

  const utm: Record<string, string> = {};
  for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "utm_id", "rg_px", "fbclid", "ttclid", "page"]) {
    const v = oneLine(input[k], 300);
    if (v) utm[k] = v;
  }

  // Data pelacakan Meta (dipakai lagi saat Purchase dikirim belakangan, mis. setelah lunas).
  const known = new Set((d.pixels ?? []).map((p) => p.key));
  const page = oneLine(input.page, 500);
  const tracking = {
    pixels: (Array.isArray(input.pixels) ? input.pixels : []).map((k) => oneLine(k, 40)).filter((k) => known.has(k)),
    fbp: oneLine(input.fbp, 200),
    fbc: oneLine(input.fbc, 300),
    ip: client.ip.slice(0, 64),
    ua: client.ua.slice(0, 400),
    url: /^https?:\/\//.test(page) ? page : "",
    ...(oneLine(input.ttp, 200) ? { ttp: oneLine(input.ttp, 200) } : {}),
    ...(oneLine(input.ttclid, 300) ? { ttclid: oneLine(input.ttclid, 300) } : {}),
    ...(attempt ? { attempt } : {}),
  };
  const purchasePixels = await purchasePixelKeys(d.db, d.pixels ?? [], utm, { now, fetchFn: d.capiFetch, site: d.site });
  if (purchasePixels.length) Object.assign(tracking, { purchase_pixels: purchasePixels });

  // Bersihkan dulu pesanan kedaluwarsa (paling sering 5 menit sekali) supaya stoknya bisa dibeli lagi.
  try {
    if (await cacheClaim(d.db, "stock-sweep", 300)) await releaseExpiredHolds(d);
  } catch { /* tidak boleh menggagalkan order */ }

  let order: OrderRow;
  try {
    await ensureStockColumn(d.db);
    const placed = await d.db.tx(async (t) => {
      // Stok dipotong di transaksi yang sama dengan pembuatan order: dua pembeli tidak bisa sama-sama lolos.
      const held = await reserveStock(t, items);
      if (!held.ok) return held;
      const created = await createOrder(t, {
      order_code: newOrderCode(now, undefined, (d.site ?? STORES.reglow).orderPrefix), store_id: (d.site ?? STORES.reglow).id, customer_name: name, customer_phone: phone, customer_email: email,
      address, district_code: district, district_label: label, note, items, subtotal,
      shipping_cost: rate.cost, service_fee: price.service_fee, other_fee: price.other_fee, points_used: price.points_used, voucher_product: price.voucher_product,
      voucher_shipping: price.voucher_shipping, total: price.total, courier: rate.courier,
      courier_service: rate.service_name !== "" ? rate.service_name : rate.service,
      courier_label: `${rate.courier_name} ${rate.service_name}`.toUpperCase(),
      payment_status: "pending", utm, tracking,
      });
      await saveHold(t, created.id, held.hold, now);
      if (price.points_used > 0 && !(await redeemPointsIn(t, created.store_id || "reglow", client.customerPhone ?? "", created.id, price.points_used))) {
        throw new PointsShort();
      }
      return created;
    });
    if ("ok" in placed) {
      const text = `${placed.name}: stok tersisa ${placed.left}`;
      return {
        status: 409,
        body: {
          success: false, code: "cart_changed", changes: [{ id: placed.id, type: "stock", stock: placed.left, text }],
          message: `Ada perubahan pada pesananmu: ${text}. Periksa lagi lalu tekan Buat Pesanan untuk melanjutkan.`,
        },
      };
    }
    order = placed;
  } catch (e) {
    if (e instanceof PointsShort) return { status: 409, body: { success: false, code: "points_insufficient", message: "Poinmu tidak cukup untuk menukar pesanan ini." } };
    return fail("Gagal menyimpan order. Coba lagi.", 500);
  }
  d.onStockChange?.();

  // Calon pembeli dengan nomor sama jadi "jadi beli". Gagal di sini tidak boleh menggagalkan order.
  try {
    await markLeadsOrdered(d.db, phone, order.order_code);
  } catch {
    /* abaikan */
  }

  if (price.voucher_code && price.voucher_product - price.code_discount > 0) {
    await addLog(d.db, order.id, `Voucher ${price.voucher_code}: -${rupiah(price.voucher_product - price.code_discount)}.`, now);
  }
  if (code?.ok && price.code_discount > 0) {
    await addLog(d.db, order.id, `Kode voucher ${code.voucher.code}: -${rupiah(price.code_discount)}.`, now);
  }

  if (isCod) {
    await updateOrder(d.db, order.id, { payment_status: "cod", payment_type: "cod" });
    await addLog(d.db, order.id, `Order COD dibuat. Total ditagih saat paket diterima: ${rupiah(price.total)}.`, now);
    queueCapi(d, order.id, ["InitiateCheckout", "Purchase"]);
    queueAccess(d, order.id);
    queueScs(d, order.id);
    return ok({ cod: true, order_code: order.order_code, total: price.total, pixels: orderPixelIds(d, order) });
  }

  // Transfer bank (VA): nomor VA dibuat langsung (Core API) dan ditampilkan di halaman pembayaran toko.
  // Gagal (mis. Core API belum aktif di akun Midtrans): lanjut memakai Snap seperti biasa.
  if (VA_METHODS[method] && d.midtrans.chargeVa) {
    try {
      const va = await d.midtrans.chargeVa(order, method, { expiryMinutes: d.settings.midtrans_expiry_minutes });
      await savePaymentInfo(d.db, order.id, va);
      queueCapi(d, order.id, ["InitiateCheckout"]);
        await addLog(d.db, order.id, `Order dibuat, menunggu transfer ${va.label} (VA ${va.number}).`, now);
      return ok({ order_code: order.order_code, total: price.total, payment: va, pixels: orderPixelIds(d, order) });
    } catch (e) {
      await addLog(d.db, order.id, `VA Core API gagal (${e instanceof Error ? e.message : "error"}), memakai Snap.`, now);
    }
  }

  let snap;
  try {
    snap = await d.midtrans.createSnap(order, method, { expiryMinutes: d.settings.midtrans_expiry_minutes, enabledPayments: d.settings.midtrans_enabled_payments });
  } catch (e) {
    await addLog(d.db, order.id, `Midtrans GAGAL: ${e instanceof Error ? e.message : "error"}`, now);
    await setPaymentStatusUnlessPaid(d.db, order.id, "failed", undefined, now);
    d.onStockChange?.();
    return fail("Gagal membuat pembayaran. Coba lagi atau hubungi admin.", 502);
  }
  await updateOrder(d.db, order.id, { snap_token: snap.token });
  queueCapi(d, order.id, ["InitiateCheckout"]);
  await addLog(d.db, order.id, `Order dibuat, menunggu pembayaran${method ? ` (${PAY_METHODS[method].label})` : ""}.`, now);
  return ok({ order_code: order.order_code, token: snap.token, redirect_url: snap.redirect_url, total: price.total, pixels: orderPixelIds(d, order) });
}

export interface CartChange { id: string; type: "price" | "gone" | "stock"; price?: number; stock?: number; text: string }

/**
 * Bandingkan isi keranjang dari browser dengan data server. Harga hanya dibandingkan bila browser mengirimnya
 * (halaman checkout lama tidak mengirim harga).
 */
export function cartChanges(products: Record<string, CheckoutProduct>, raw: unknown, lines: Line[]): CartChange[] {
  const out: CartChange[] = [];
  const seen = new Set<string>();
  for (const it of Array.isArray(raw) ? raw : []) {
    if (!it || typeof it !== "object") continue;
    const r = it as { id?: unknown; qty?: unknown; price?: unknown; name?: unknown };
    if (Math.trunc(Number(r.qty) || 0) <= 0) continue;
    const key = productKey(products, r.id);
    if (key === null) {
      const id = oneLine(r.id, 60);
      if (!id || seen.has(id)) continue;
      seen.add(id);
      const name = oneLine(r.name, 100) || "Salah satu produk";
      out.push({ id, type: "gone", text: `${name}: sudah habis atau tidak tersedia lagi` });
      continue;
    }
    if (seen.has(key)) continue;
    seen.add(key);
    const p = products[key];
    const sent = Math.round(Number(r.price));
    if (r.price !== undefined && r.price !== null && r.price !== "" && Number.isFinite(sent) && sent !== p.price) {
      out.push({ id: key, type: "price", price: p.price, text: `${p.name}: harga berubah dari ${rupiah(sent)} menjadi ${rupiah(p.price)}` });
    }
  }
  for (const l of lines) {
    const stock = l.product.stock;
    if (stock !== undefined && stock !== null && l.qty > stock) {
      out.push({ id: l.product.id, type: "stock", stock, text: `${l.product.name}: stok tersisa ${stock}` });
    }
  }
  return out;
}

/** Pesanan dari percobaan yang sama (masih menunggu bayar / COD, maks. 1 jam): kembalikan lagi, jangan buat baru. */
async function replayAttempt(d: CheckoutDeps, attempt: string, phone: string): Promise<Reply | null> {
  const since = new Date(d.now().getTime() - 60 * 60_000).toISOString();
  const [row] = await d.db.query<{ order_code: string }>(
    `select order_code from orders where tracking->>'attempt' = $1 and customer_phone = $2 and created_at >= $3
       and payment_status in ('pending', 'cod') order by id desc limit 1`,
    [attempt, phone, since],
  );
  if (!row) return null;
  const o = await getOrderByCode(d.db, row.order_code);
  if (!o) return null;
  if (o.payment_status === "cod") return ok({ cod: true, order_code: o.order_code, total: o.total });
  const va = vaInfo(o);
  if (va) return ok({ order_code: o.order_code, total: o.total, payment: va });
  if (o.snap_token) return ok({ order_code: o.order_code, token: o.snap_token, redirect_url: "", total: o.total });
  return null;
}

/** Tombol "Pakai" di Voucher Toko: cek kode tanpa membuat order. */
export function checkVoucherCode(d: Pick<CheckoutDeps, "store" | "now">, raw: unknown): Reply {
  const r = codeVoucher(d.store, d.now(), raw);
  if (!r.ok) return { status: 404, body: { success: false, message: r.message } };
  const v = r.voucher;
  return ok({ voucher: { code: v.code, label: v.label, type: v.type, value: v.value, min: v.min, max: v.max } });
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

/** "16 Des 2026, 10:30" dalam WIB. */
export function wibLabel(d: Date | string): string {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date(d)).map((x) => [x.type, x.value]));
  return `${p.day} ${MONTHS[Number(p.month) - 1]} ${p.year}, ${p.hour}:${p.minute}`;
}

export function payLabel(type: string): string {
  if (type === "cod") return "COD - Bayar di Tempat";
  return PAY_METHODS[type]?.label ?? type.replace(/_/g, " ").toUpperCase();
}

/** ID Pixel untuk Purchase di browser (akun iklan yang diklik bila dikenali; kosong = semua Pixel). */
function orderPixelIds(d: CheckoutDeps, order: OrderRow): string[] {
  const t = (order.tracking ?? {}) as { pixels?: string[]; purchase_pixels?: string[] };
  const keys = t.purchase_pixels?.length ? t.purchase_pixels : (t.pixels ?? []);
  return (d.pixels ?? []).filter((p) => !keys.length || keys.includes(p.key)).map((p) => p.pixel_id);
}

/** Info VA tersimpan di order (null bila bukan VA / kolom belum ada). */
function vaInfo(order: OrderRow): Record<string, unknown> | null {
  const p = order.payment_info;
  return p && typeof p === "object" && p.type === "va" && p.number ? p : null;
}

export async function orderStatus(d: CheckoutDeps, code: string): Promise<Reply> {
  let order = await getOrderByCode(d.db, oneLine(code, 50));
  if (!order) return fail("Order tidak ditemukan.", 404);
  const now = d.now();

  // Masih menunggu pembayaran online: cek langsung ke Midtrans, maks. 1x per 10 detik per order,
  // supaya halaman terima kasih tetap ter-update walau notifikasi terlambat.
  const va = vaInfo(order);
  if (order.payment_status === "pending" && (order.snap_token || va)) {
    const [claim] = await d.db.query<{ id: number }>(
      "update orders set last_polled_at = $2 where id = $1 and (last_polled_at is null or last_polled_at <= $3) returning id",
      [order.id, now.toISOString(), new Date(now.getTime() - 10_000).toISOString()],
    );
    if (claim) {
      try {
        const st = await d.midtrans.getStatus(order.order_code);
        if (st.transaction_status && Math.round(Number(st.gross_amount ?? 0)) === order.total) {
          const mapped = mapStatus(st);
          if (mapped === "paid") await markPaid(d, order, str(st.payment_type, 40));
          else if (mapped === "failed") await setPaymentStatusUnlessPaid(d.db, order.id, "failed");
          order = (await getOrder(d.db, order.id))!;
        }
      } catch { /* status lama tetap ditampilkan */ }
    }
  }

  return ok({
    order_code: order.order_code,
    created_at: wibLabel(order.created_at),
    first_name: order.customer_name.trim().split(/\s+/)[0] ?? "",
    payment_status: order.payment_status,
    payment_label: payLabel(order.payment_type),
    snap_token: order.payment_status === "pending" ? order.snap_token : "",
    payment: order.payment_status === "pending" ? va : null,
    resi: order.resi,
    courier: order.courier_label,
    shipping_status: order.shipping_status,
    items: order.items.map((it) => ({ id: it.id, name: it.name, qty: Number(it.qty), price: Number(it.price), image: d.products[it.id]?.image ?? "" })),
    subtotal: order.subtotal,
    shipping_cost: order.shipping_cost,
    voucher_product: order.voucher_product,
    voucher_shipping: order.voucher_shipping,
    service_fee: order.service_fee,
    other_fee: Number(order.other_fee ?? 0),
    points_used: Number(order.points_used ?? 0),
    total: order.total,
    pixels: orderPixelIds(d, order),
  });
}

/** Tandai lunas (idempoten), lalu kirim ke Lincah bila diaktifkan. */
export async function markPaid(d: CheckoutDeps, order: OrderRow, paymentType: string): Promise<void> {
  const now = d.now();
  const changed = await d.db.query<{ id: number }>(
    `update orders set payment_status = 'paid', payment_type = $2, paid_at = $3, updated_at = now()
      where id = $1 and payment_status <> 'paid' returning id`,
    [order.id, paymentType, now.toISOString()],
  );
  if (changed.length) {
    await addLog(d.db, order.id, `Pembayaran lunas (${paymentType}).`, now);
    if (await retakeStock(d.db, order.id, now)) d.onStockChange?.();
    queueCapi(d, order.id, ["Purchase"]);
    queueAccess(d, order.id);
    queueScs(d, order.id);
  }
  if (d.settings.shipping_provider === "lincah" && d.settings.lincah_auto_ship) await ship(d, order.id);
}

export const SHIP_LOCK = "__proses__";
const SHIP_CLAIM_MS = 2 * 60_000;

/** Buat pengiriman di Lincah. Dilewati bila belum lunas atau sudah pernah dibuat. */
export async function ship(d: CheckoutDeps, orderId: number): Promise<boolean> {
  if (!d.lincah) return false;
  const now = d.now();
  // Kunci: hanya satu proses yang bisa mengubah lincah_order_id dari '' ke penanda. Klaim yang macet
  // (fungsi server berhenti di tengah jalan) dianggap lepas setelah 2 menit.
  const [locked] = await d.db.query<{ id: number }>(
    `update orders set lincah_order_id = $2, ship_claimed_at = $3
      where id = $1 and payment_status = 'paid'
        and (lincah_order_id = '' or (lincah_order_id = $2 and (ship_claimed_at is null or ship_claimed_at < $4)))
      returning id`,
    [orderId, SHIP_LOCK, now.toISOString(), new Date(now.getTime() - SHIP_CLAIM_MS).toISOString()],
  );
  if (!locked) return false;
  const order = (await getOrder(d.db, orderId))!;
  try {
    const res = await d.lincah.createShipment(order, d.products);
    const data = (res.data ?? {}) as Record<string, unknown>;
    await updateOrder(d.db, orderId, {
      lincah_order_id: String(data.id ?? data._id ?? "") || "tanpa-id",
      lincah_no_order: String(data.no_order ?? ""),
      resi: String(data.resi ?? ""),
      shipping_status: String(data.status ?? "waiting"),
    });
    await addLog(d.db, orderId, `Lincah: pengiriman dibuat. No order ${data.no_order ?? "-"}, resi ${data.resi || "pending"}.`, now);
    return true;
  } catch (e) {
    await updateOrder(d.db, orderId, { lincah_order_id: "" });
    await addLog(d.db, orderId, `Lincah GAGAL buat pengiriman: ${e instanceof Error ? e.message : "error"}. Cek dashboard Lincah sebelum mencoba lagi agar tidak dobel.`, now);
    return false;
  }
}

export async function handleMidtransNotify(d: CheckoutDeps, payload: unknown): Promise<Reply> {
  if (!payload || typeof payload !== "object" || !(payload as Record<string, unknown>).order_id) return fail("Payload tidak valid.");
  const p = payload as Record<string, unknown>;
  if (!verifySignature(p, d.secrets.midtrans.serverKey)) return fail("Signature tidak valid.", 403);

  const order = await getOrderByCode(d.db, oneLine(p.order_id, 50));
  // Bukan order situs ini (mis. order RGL dari reglowofficial.com di akun Midtrans yang sama).
  if (!order) return ok({ message: "ignored" });

  // Konfirmasi ulang ke API status Midtrans sebelum mengubah status.
  let status: Record<string, unknown> = p;
  try {
    const st = await d.midtrans.getStatus(order.order_code);
    if (st.transaction_status) status = st;
  } catch { /* pakai payload yang signature-nya sudah valid */ }

  const gross = Math.round(Number(status.gross_amount ?? 0));
  if (gross !== order.total) {
    // Jawab 200 supaya Midtrans tidak terus mengirim ulang; status order tidak diubah, cukup dicatat sekali.
    const warn = `PERINGATAN: nominal Midtrans ${gross} tidak sama dengan total order ${order.total}.`;
    if (!order.log.includes(warn)) await addLog(d.db, order.id, `${warn} Status tidak diubah, cek manual di dashboard Midtrans.`, d.now());
    return ok({ message: "amount mismatch" });
  }

  const ts = str(status.transaction_status, 40);
  if (ts === "partial_refund" || ts === "refund") {
    const refunded = Math.round(Number(status.refund_amount ?? 0));
    const full = ts === "refund" && (refunded <= 0 || refunded >= order.total);
    const text = full
      ? `Refund penuh ${rupiah(refunded > 0 ? refunded : order.total)}.`
      : `Refund sebagian ${rupiah(refunded)} dari total ${rupiah(order.total)}.`;
    if (full) await updateOrder(d.db, order.id, { payment_status: "refunded" });
    if (!order.log.includes(text)) await addLog(d.db, order.id, text, d.now());
    return ok({});
  }

  const mapped = mapStatus(status);
  const ptype = str(status.payment_type, 40);
  if (mapped === "paid") {
    await markPaid(d, order, ptype);
  } else if (mapped !== "refunded") {
    if (await setPaymentStatusUnlessPaid(d.db, order.id, mapped, ptype, d.now())) {
      if (mapped === "failed") d.onStockChange?.();
      await addLog(d.db, order.id, `Status pembayaran: ${str(status.transaction_status, 40) || mapped}`, d.now());
    }
  }
  return ok({});
}

function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Update status pengiriman dari Lincah. providedSecret diambil route dari header / query. */
export async function handleLincahWebhook(d: CheckoutDeps, payload: unknown, providedSecret: string): Promise<Reply> {
  const secret = d.secrets.lincah.webhookSecret;
  if (!secret) return fail("Webhook secret belum diatur.", 403);
  if (!providedSecret || !safeEqual(secret, providedSecret)) return fail("Autentikasi webhook tidak valid.", 403);
  if (!payload || typeof payload !== "object" || !(payload as Record<string, unknown>).event) return fail("Payload tidak valid.");

  const p = payload as { event: unknown; data?: Record<string, unknown> };
  const data = p.data && typeof p.data === "object" ? p.data : {};
  const order = await getOrderByLincah(d.db, oneLine(data.orderId, 60), oneLine(data.noOrder, 60));
  if (!order) return ok({ message: "order not found" });

  const now = d.now();
  const awb = oneLine(data.awb, 60);
  const patch: { resi?: string; shipping_status?: string } = {};
  if (awb) patch.resi = awb;
  const event = oneLine(p.event, 60);
  const resiNote = awb ? ` (resi ${awb})` : "";
  switch (event) {
    case "order.status":
      patch.shipping_status = oneLine(data.status, 30);
      await addLog(d.db, order.id, `Lincah status: ${patch.shipping_status}${resiNote}`, now);
      break;
    case "order.pickup":
      patch.shipping_status = "pickup";
      await addLog(d.db, order.id, `Paket sudah dijemput kurir${resiNote}.`, now);
      break;
    case "order.partialCost":
      await addLog(d.db, order.id, `Lincah: ongkir berubah menjadi ${rupiah(Number(data.cost ?? 0))}.`, now);
      break;
    default:
      await addLog(d.db, order.id, `Lincah event: ${event}`, now);
  }
  if (Object.keys(patch).length) await updateOrder(d.db, order.id, patch);
  return ok({});
}
