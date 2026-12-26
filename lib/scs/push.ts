/**
 * Kirim order ke SCS (website kantor): COD begitu dibuat, transfer setelah lunas.
 * Mati selama tanggal mulai (Pengaturan Checkout -> Lainnya, `scs_since`) kosong atau kunci API belum diisi.
 * Kegagalan di sini tidak pernah menggagalkan checkout; yang gagal sementara dikirim ulang oleh sweepScs.
 */
import { timingSafeEqual } from "node:crypto";
import type { Db } from "@/lib/db/sql";
import { adInfoForOrders } from "@/lib/checkout/ad-names";
import { addLog, getOrder } from "@/lib/checkout/orders";
import { STORES, type StoreDef } from "@/lib/store/site";
import { ScsDataError, scsPayload } from "./payload";
import { masterSku } from "./sku";

export const SCS_URL = "https://scs.sinergisuperapp.com/api/v1/website-orders";

export interface ScsDeps {
  db: Db; now: () => Date; fetch?: typeof fetch;
  /** Kunci API order website SCS milik toko ini. */
  apiKey: string;
  /** Tanggal mulai "YYYY-MM-DD" (WIB); kosong = mati. */
  since: string;
  site?: StoreDef;
}

export type ScsState = "sending" | "sent" | "retry" | "rejected" | "failed";
export interface ScsRow { state: ScsState; tries: number; next_at: Date | null; sent_at: Date | null; scs_status: string; error: string }

const STALE_MS = 2 * 60_000;
const GIVE_UP_MS = 24 * 3600_000;
const DELAY_MIN = [1, 5, 30, 60];
const BATCH = 20;

const TABLE_SQL = [
  `create table if not exists scs_orders (
    order_id bigint primary key references orders(id) on delete cascade,
    state text not null default 'sending' check (state in ('sending', 'sent', 'retry', 'rejected', 'failed')),
    tries int not null default 0,
    first_at timestamptz not null default now(),
    claimed_at timestamptz not null default now(),
    next_at timestamptz,
    sent_at timestamptz,
    scs_status text not null default '',
    error text not null default ''
  )`,
  "alter table scs_orders enable row level security",
  "revoke all on scs_orders from anon, authenticated",
];

async function tableExists(db: Db): Promise<boolean> {
  const [r] = await db.query<{ t: string | null }>("select to_regclass('public.scs_orders')::text t");
  return !!r?.t;
}

const ensured = new WeakSet<Db>();
async function ensureTable(db: Db): Promise<void> {
  if (ensured.has(db)) return;
  if (!(await tableExists(db))) for (const s of TABLE_SQL) await db.query(s);
  ensured.add(db);
}

const siteOf = (d: ScsDeps) => d.site ?? STORES.reglow;
const sinceIso = (since: string) => `${since}T00:00:00+07:00`;

/** Tanggal mulai terisi dan sudah tiba, dan kunci terpasang. */
export function scsActive(d: Pick<ScsDeps, "apiKey" | "since" | "now">): boolean {
  return !!d.apiKey && !!d.since && d.now().getTime() >= new Date(sinceIso(d.since)).getTime();
}

/** Status kirim satu order untuk admin; null = belum pernah dikirim. */
export async function scsRow(db: Db, orderId: number): Promise<ScsRow | null> {
  if (!(await tableExists(db))) return null;
  const [r] = await db.query<ScsRow>("select state, tries, next_at, sent_at, scs_status, error from scs_orders where order_id = $1", [orderId]);
  return r ?? null;
}

/** Harga normal satuan per SKU master SCS di toko ini, untuk membagi harga bundling. */
async function refPrices(db: Db, store: string): Promise<Map<string, number>> {
  const rows = await db.query<{ sku: string; price: number }>(
    `select coalesce(v.sku, p.sku) sku, coalesce(nullif(v.price, 0), p.price) price
       from products p left join product_variants v on v.product_id = p.id
      where p.store_id = $1 and coalesce(v.sku, p.sku) ~ '^\\S+$'`,
    [store],
  );
  const out = new Map<string, number>();
  for (const r of rows) {
    const sku = masterSku(r.sku), price = Number(r.price);
    if (sku && price > 0) out.set(sku, Math.max(out.get(sku) ?? 0, price));
  }
  return out;
}

type Outcome = { state: "sent"; scsStatus: string; duplicate: boolean } | { state: "retry" | "rejected"; error: string };

async function post(d: ScsDeps, body: unknown): Promise<Outcome> {
  let res: Response;
  try {
    res = await (d.fetch ?? fetch)(SCS_URL, {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": d.apiKey },
      body: JSON.stringify(body),
      redirect: "error", // kunci tidak boleh ikut terkirim ke alamat lain
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    return { state: "retry", error: "SCS tidak bisa dihubungi" };
  }
  const j = (await res.json().catch(() => null)) as
    { ok?: boolean; data?: { status?: string; duplicate?: boolean }; error?: { code?: string; message?: string } } | null;
  if (res.ok && j?.ok) return { state: "sent", scsStatus: String(j.data?.status ?? ""), duplicate: !!j.data?.duplicate };
  const error = [`HTTP ${res.status}`, j?.error?.code, j?.error?.message].filter(Boolean).join(" · ").slice(0, 500);
  // 400/401/403/409 hasilnya akan sama bila diulang; selain itu dianggap gangguan sementara.
  return { state: [400, 401, 403, 409].includes(res.status) ? "rejected" : "retry", error };
}

/**
 * Kirim satu order. `manual` = tombol admin: tidak terikat tanggal mulai, dan mengulang yang ditolak.
 * null = tidak dikirim (mati, belum closing, order toko lain, sudah terkirim, atau sedang dikirim proses lain).
 */
export async function sendToScs(d: ScsDeps, orderId: number, manual = false): Promise<ScsState | null> {
  if (manual ? !d.apiKey : !scsActive(d)) return null;
  const now = d.now();
  const site = siteOf(d);
  await ensureTable(d.db);
  // Klaim: hanya satu proses yang mengirim. Klaim macet lepas setelah 2 menit.
  const [claim] = await d.db.query<{ tries: number; first_at: string | Date }>(
    `insert into scs_orders as s (order_id, state, tries, first_at, claimed_at)
     select o.id, 'sending', 1, $2, $2 from orders o
      where o.id = $1 and o.store_id = $3 and o.payment_status in ('cod', 'paid')
        and ($4::boolean or coalesce(o.paid_at, o.created_at) >= $5::timestamptz)
     on conflict (order_id) do update set state = 'sending', tries = s.tries + 1, claimed_at = $2,
        first_at = case when $4::boolean then $2 else s.first_at end
      where (s.state = 'retry' and ($4::boolean or s.next_at <= $2))
         or (s.state = 'sending' and s.claimed_at < $6)
         or ($4::boolean and s.state in ('rejected', 'failed'))
     returning tries, first_at`,
    [orderId, now.toISOString(), site.id, manual, d.since ? sinceIso(d.since) : null, new Date(now.getTime() - STALE_MS).toISOString()],
  );
  if (!claim) return null;

  const order = (await getOrder(d.db, orderId))!;
  let out: Outcome;
  try {
    const campaign = String(order.utm?.utm_campaign ?? "").trim();
    const name = campaign ? (await adInfoForOrders(d.db, [{ utm_campaign: campaign }])).get(campaign)?.name : "";
    out = await post(d, scsPayload(order, site.label, name, await refPrices(d.db, site.id)));
  } catch (e) {
    out = { state: e instanceof ScsDataError ? "rejected" : "retry", error: e instanceof Error ? e.message : "error" };
  }

  const end = d.now();
  if (out.state === "sent") {
    await d.db.query("update scs_orders set state = 'sent', sent_at = $2, next_at = null, scs_status = $3, error = '' where order_id = $1",
      [orderId, end.toISOString(), out.scsStatus]);
    await addLog(d.db, orderId, `SCS: order ${out.duplicate ? "sudah ada" : "masuk"}${out.scsStatus ? ` (status ${out.scsStatus})` : ""}.`, end);
    return "sent";
  }
  const tries = Number(claim.tries);
  const giveUp = end.getTime() - new Date(claim.first_at).getTime() >= GIVE_UP_MS;
  const state = out.state === "retry" && giveUp ? "failed" : out.state;
  const next = state === "retry" ? new Date(end.getTime() + DELAY_MIN[Math.min(tries, DELAY_MIN.length) - 1] * 60_000).toISOString() : null;
  await d.db.query("update scs_orders set state = $2, next_at = $3, error = $4 where order_id = $1", [orderId, state, next, out.error]);
  // Percobaan ulang otomatis tidak dicatat satu per satu supaya log order tetap terbaca.
  if (state !== "retry" || tries === 1) {
    await addLog(d.db, orderId, `SCS GAGAL: ${out.error}.${state === "retry" ? " Akan dikirim ulang otomatis." : " Perlu dicek, lalu kirim ulang dari halaman order."}`, end);
  }
  return state;
}

/** Kirim order yang terlewat dan ulangi yang gagal sementara. */
export async function sweepScs(d: ScsDeps, limit = BATCH): Promise<{ sent: number; failed: number }> {
  const out = { sent: 0, failed: 0 };
  if (!scsActive(d)) return out;
  await ensureTable(d.db);
  const now = d.now();
  const rows = await d.db.query<{ id: number }>(
    `select o.id from orders o left join scs_orders s on s.order_id = o.id
      where o.store_id = $1 and o.payment_status in ('cod', 'paid') and coalesce(o.paid_at, o.created_at) >= $2
        and (s.order_id is null or (s.state = 'retry' and s.next_at <= $3) or (s.state = 'sending' and s.claimed_at < $4))
      order by o.id limit ${Math.max(1, Math.trunc(limit))}`,
    [siteOf(d).id, sinceIso(d.since), now.toISOString(), new Date(now.getTime() - STALE_MS).toISOString()],
  );
  for (const r of rows) {
    const s = await sendToScs(d, Number(r.id));
    if (s === "sent") out.sent++;
    else if (s) out.failed++;
    if (s === "retry") break; // SCS sedang terganggu: sisanya menunggu putaran berikutnya
  }
  return out;
}

const same = (a: string, b: string) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/** Dipanggil n8n berkala (header x-reglow-secret = rahasia webhook WhatsApp di admin). */
export async function scsSyncHttp(req: Request, d: ScsDeps, secret: string): Promise<Response> {
  if (!secret) return Response.json({ ok: false }, { status: 503 });
  if (!same(req.headers.get("x-reglow-secret") ?? "", secret)) return Response.json({ ok: false }, { status: 401 });
  return Response.json({ ok: true, active: scsActive(d), ...(await sweepScs(d)) });
}
