/**
 * Mesin journey. `tick` dipanggil tiap menit: catat event order, masukkan pelanggan, keluarkan yang selesai, lalu jalankan
 * langkah yang jatuh tempo. Semua status ada di Postgres, jadi tick boleh terlambat, dobel, atau mati di tengah jalan.
 */
import type { Db } from "@/lib/db/sql";
import { normalizePhone } from "@/lib/customer/account";
import { hasPromoConsent } from "./contacts";
import { findNode, follow, UNITS, type Condition, type Graph, type JourneyNode, type JourneySettings, type NodeOf, type Stop } from "./graph";

export interface TickDeps {
  db: Db; store: string; siteUrl: string; now: () => Date;
  /** Masa berlaku pembayaran (menit) bila Midtrans belum memberi waktu kedaluwarsa. */
  expiryMinutes: number;
  fetch?: typeof fetch;
}
export interface TickResult { on: boolean; entered: number; exited: number; steps: number; sent: number }

interface Settings { sending_on: boolean; quiet_from: number; quiet_to: number; daily_cap: number; webhook_url: string; webhook_secret: string }
interface Run { id: number; journey_id: number; version: number; order_id: number; phone: string; node_id: string; waiting: boolean; deadline_at: string | Date | null }
interface Order { id: number; order_code: string; customer_name: string; total: string; payment_status: string; resi: string; created_at: string | Date; expires_at: string | null }

const BATCH = 50;
const CLAIM_MS = 120_000;
const POLL_MS = 5 * 60_000;
const MAX_STEPS = 60;
const WIB = 7 * 3600_000;
const iso = (ms: number) => new Date(ms).toISOString();
const rupiah = (n: number) => `Rp${Math.round(n).toLocaleString("id-ID")}`;

/** Event diturunkan dari tabel orders, jadi kode checkout tidak perlu tahu soal journey. */
export async function scanEvents(db: Db, store: string, now: Date): Promise<void> {
  // Pertama kali: order lama dicatat dengan waktu aslinya supaya tidak dianggap baru terjadi.
  const [first] = await db.query<{ x: boolean }>("select not exists (select 1 from journey_events where store_id = $1) x", [store]);
  await db.query(
    `insert into journey_events (store_id, order_id, event, at)
     select o.store_id, o.id, e.event, e.at from orders o cross join lateral (values
       ('order_unpaid', o.payment_status = 'pending', o.created_at),
       ('order_cod', o.payment_status = 'cod', o.created_at),
       ('order_paid', o.payment_status = 'paid', coalesce(o.paid_at, o.created_at)),
       ('order_shipped', o.resi <> '' and o.payment_status in ('paid', 'cod'), case when $3 then o.created_at else $2::timestamptz end),
       ('order_delivered', o.payment_status in ('paid', 'cod') and o.shipping_status ~* 'deliver(ed)?$|received|diterima|selesai|done|success|complete'
          and o.shipping_status !~* 'undeliver|not |gagal|tidak|belum|retur', case when $3 then o.created_at else $2::timestamptz end)
     ) e (event, hit, at)
     where o.store_id = $1 and o.created_at > $2::timestamptz - interval '45 days' and e.hit
     on conflict (order_id, event) do nothing`, [store, now.toISOString(), first?.x === true]);
}

/** Pembanding dipilih dari nomor HP: orang yang sama selalu di kelompok yang sama dalam satu journey. */
export function inHoldout(journeyId: number, phone: string, percent: number): boolean {
  return bucket(`h:${journeyId}:${phone}`) < percent;
}
function bucket(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  return ((h ^ (h >>> 16)) >>> 0) % 100;
}

async function enter(d: TickDeps, now: Date): Promise<number> {
  const journeys = await d.db.query<{ id: number; version: number; open_since: string | Date; graph: Graph; settings: JourneySettings }>(
    `select j.id, v.version, j.open_since, v.graph, v.settings from journeys j join journey_versions v on v.journey_id = j.id and v.version = j.live_version
      where j.store_id = $1 and j.entry_open and j.open_since is not null`, [d.store]);
  let n = 0;
  for (const j of journeys) {
    const start = j.graph.nodes.find((x): x is NodeOf<"entry"> => x.type === "entry");
    if (!start) continue;
    const rows = await d.db.query<{ order_id: number; at: string | Date; customer_phone: string }>(
      `select e.order_id, e.at, o.customer_phone from journey_events e join orders o on o.id = e.order_id
        where e.store_id = $1 and o.store_id = $1 and e.event = $2 and e.at >= $3 and e.at > $4
          and not exists (select 1 from journey_runs r where r.journey_id = $5 and r.order_id = e.order_id)
        order by e.at limit 500`, [d.store, start.config.event, j.open_since, iso(now.getTime() - 86400_000), j.id]);
    for (const e of rows) {
      const phone = normalizePhone(e.customer_phone);
      if (!phone) continue;
      const held = inHoldout(Number(j.id), phone, j.settings.holdout);
      const done = await d.db.query(
        `insert into journey_runs (store_id, journey_id, version, order_id, phone, status, node_id, due_at, entered_at)
         select $1, $2, $3, $4, $5, $6, $7, $8, $8
          where not ($9 and exists (select 1 from journey_runs r where r.journey_id = $2 and r.phone = $5))
         on conflict (journey_id, order_id) do nothing returning id`,
        [d.store, j.id, j.version, e.order_id, phone, held ? "holdout" : "active", start.id, new Date(e.at).toISOString(), start.config.reentry === "once"]);
      n += done.length;
    }
  }
  return n;
}

const STOP_SQL: Record<Stop, string> = {
  paid: "o.payment_status in ('paid', 'cod')",
  closed: "o.payment_status in ('failed', 'refunded')",
  other_order: `exists (select 1 from orders x where x.store_id = o.store_id and x.customer_phone = o.customer_phone and x.id <> o.id
    and x.payment_status in ('paid', 'cod') and x.created_at >= o.created_at)`,
};
const STOP_CASE = (Object.keys(STOP_SQL) as Stop[]).map((k) => `when v.settings->'stops' ? '${k}' and ${STOP_SQL[k]} then '${k}'`).join(" ");

/** Keluarkan run yang tujuannya tercapai dan batalkan pesan yang belum dilihat. Tanpa runId: semua run aktif. */
async function exitFinished(d: TickDeps, now: Date, runId?: number): Promise<number> {
  const rows = await d.db.query<{ id: number }>(
    `update journey_runs r set status = 'exited', exit_reason = q.reason, ended_at = $2, claimed_until = null
       from (select r2.id, case ${STOP_CASE} end reason from journey_runs r2 join orders o on o.id = r2.order_id
               join journey_versions v on v.journey_id = r2.journey_id and v.version = r2.version
              where r2.store_id = $1 and r2.status = 'active' and ($3::bigint is null or r2.id = $3)) q
      where r.id = q.id and q.reason is not null and r.status = 'active' returning r.id`, [d.store, now.toISOString(), runId ?? null]);
  return rows.length;
}

/** Pesan yang masih menunggu ikut batal, termasuk milik run yang sudah sampai Selesai. */
async function cancelStale(d: TickDeps, now: Date): Promise<void> {
  await d.db.query(
    `update journey_messages m set status = 'cancelled', updated_at = $2, detail = q.reason
       from (select m2.id, case when r.status = 'exited' then r.exit_reason else (case ${STOP_CASE} end) end reason
               from journey_messages m2 join journey_runs r on r.id = m2.run_id join orders o on o.id = r.order_id
               join journey_versions v on v.journey_id = r.journey_id and v.version = r.version
              where m2.store_id = $1 and m2.status = 'pending') q
      where m.id = q.id and q.reason is not null and m.status = 'pending'`, [d.store, now.toISOString()]);
}

const ORDER_SQL = `select o.id, o.order_code, o.customer_name, o.total, o.payment_status, o.resi, o.created_at, o.payment_info->>'expires_at' expires_at
  from orders o where o.store_id = $1 and o.id = $2`;

export function expiryOf(o: Pick<Order, "created_at" | "expires_at">, expiryMinutes: number): number {
  const t = o.expires_at ? Date.parse(o.expires_at) : NaN;
  return Number.isFinite(t) ? t : new Date(o.created_at).getTime() + expiryMinutes * 60_000;
}

/** Jam tenang WIB; mengembalikan waktu selesainya bila `at` ada di dalamnya. */
export function quietUntil(at: number, from: number, to: number): number | null {
  if (from === to) return null;
  const local = new Date(at + WIB), h = local.getUTCHours();
  if (!(from < to ? h >= from && h < to : h >= from || h < to)) return null;
  const end = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate(), to) - WIB;
  return end > at ? end : end + 86400_000;
}

export function waitEnd(c: NodeOf<"wait">["config"], now: number, expiry: number): number {
  if (c.mode === "for") return now + c.amount * UNITS[c.unit] * 60_000;
  if (c.mode === "before_expiry") return Math.max(now, expiry - c.amount * UNITS[c.unit] * 60_000);
  const local = new Date(now + WIB);
  const [h, m] = c.time.split(":").map(Number);
  const at = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + c.days, h, m) - WIB;
  // Jamnya sudah lewat hari ini: jam yang sama besok.
  return at >= now ? at : at + 86400_000;
}

async function holds(d: TickDeps, run: Run, o: Order, c: { condition: Condition; value: number }): Promise<boolean> {
  const any = async (sql: string, params: unknown[]) => (await d.db.query<{ x: boolean }>(`select exists (${sql}) x`, params))[0]?.x === true;
  const message = (channel: string, statuses: string) => any(`select 1 from journey_messages where run_id = $1 and channel = '${channel}' and status in (${statuses})`, [run.id]);
  switch (c.condition) {
    case "paid": return o.payment_status === "paid" || o.payment_status === "cod";
    case "shipped": return o.resi !== "";
    case "total_min": return Number(o.total) >= c.value;
    case "other_order": return any(`select 1 from orders o where o.store_id = $1 and o.id = $2 and ${STOP_SQL.other_order}`, [d.store, o.id]);
    case "has_visitor": return any("select 1 from contact_links where store_id = $1 and order_id = $2", [d.store, o.id]);
    case "promo_consent": return hasPromoConsent(d.db, d.store, run.phone);
    case "popup_shown": return message("popup", "'shown', 'clicked', 'closed'");
    case "popup_clicked": return message("popup", "'clicked'");
    case "cs_done": return message("cs_task", "'done'");
  }
}

function render(tpl: string, o: Order, siteUrl: string): string {
  const vars: Record<string, string> = {
    nama: (o.customer_name || "Kak").trim().split(/\s+/)[0], order: o.order_code, total: rupiah(Number(o.total)),
    link_bayar: `${siteUrl.replace(/\/$/, "")}/terima-kasih?order=${encodeURIComponent(o.order_code)}`,
  };
  return tpl.replace(/\{(\w+)\}/g, (all, k: string) => (Object.hasOwn(vars, k) ? vars[k] : all));
}

type Send = NodeOf<"popup"> | NodeOf<"cs_task"> | NodeOf<"webhook">;
const isSend = (n: JourneyNode): n is Send => n.type === "popup" || n.type === "cs_task" || n.type === "webhook";

async function send(d: TickDeps, s: Settings, run: Run, o: Order, node: Send, now: Date): Promise<boolean> {
  const c = node.config as Record<string, string>;
  const payload: Record<string, string> = node.type === "webhook" ? { name: c.name }
    : Object.fromEntries(Object.entries(c).map(([k, v]) => [k, render(v, o, d.siteUrl)]));
  // Batas harian menghitung yang mengganggu pelanggan; tugas CS dinilai CS sendiri.
  const capped = node.type !== "cs_task" && Number((await d.db.query<{ n: number }>(
    `select count(*)::int n from journey_messages where store_id = $1 and phone = $2 and channel <> 'cs_task'
       and status not in ('skipped', 'cancelled', 'failed') and created_at > $3`, [d.store, run.phone, iso(now.getTime() - 86400_000)]))[0]?.n) >= s.daily_cap;
  const noHook = node.type === "webhook" && !s.webhook_url;
  const [m] = await d.db.query<{ id: number }>(
    `insert into journey_messages (store_id, run_id, node_id, channel, status, phone, payload, detail, created_at, updated_at)
     values ($1, $2, $3, $4, $5, $6, $7::text::jsonb, $8, $9, $9) on conflict (run_id, node_id) do nothing returning id`,
    [d.store, run.id, node.id, node.type, capped || noHook ? "skipped" : node.type === "webhook" ? "sending" : "pending", run.phone, JSON.stringify(payload),
      capped ? "Batas pesan harian tercapai" : noHook ? "Alamat n8n belum diisi" : "", now.toISOString()]);
  if (!m) {
    // Tick sebelumnya mati setelah mulai mengirim: hasilnya tidak diketahui, jangan kirim ulang.
    await d.db.query("update journey_messages set status = 'unclear', detail = 'Server berhenti saat mengirim', updated_at = $3 where run_id = $1 and node_id = $2 and status = 'sending'", [run.id, node.id, now.toISOString()]);
    return false;
  }
  if (capped || noHook) return false;
  if (node.type !== "webhook") return true;
  let status = "sent", detail = "";
  try {
    const res = await (d.fetch ?? fetch)(s.webhook_url, {
      method: "POST", redirect: "manual", signal: AbortSignal.timeout(10_000),
      headers: { "content-type": "application/json", "x-journey-secret": s.webhook_secret, "x-idempotency-key": `journey-${m.id}` },
      body: JSON.stringify({ type: "journey", name: c.name, message_id: Number(m.id), phone: run.phone, customer_name: render("{nama}", o, d.siteUrl), order_code: o.order_code, total: render("{total}", o, d.siteUrl), pay_url: render("{link_bayar}", o, d.siteUrl) }),
    });
    if (!res.ok) { status = res.status >= 500 ? "unclear" : "failed"; detail = `n8n menjawab HTTP ${res.status}`; }
  } catch (e) {
    status = "unclear"; detail = e instanceof Error && e.name === "TimeoutError" ? "n8n tidak menjawab dalam 10 detik" : "Sambungan ke n8n terputus";
  }
  await d.db.query("update journey_messages set status = $2, detail = $3, updated_at = $4 where id = $1", [m.id, status, detail, now.toISOString()]);
  return status === "sent";
}

/** Jalankan satu run sampai harus menunggu atau selesai. */
async function advance(d: TickDeps, s: Settings, run: Run, graph: Graph, out: TickResult): Promise<void> {
  const park = (due: number, deadline: number | null = null) => d.db.query(
    "update journey_runs set node_id = $2, waiting = true, due_at = $3, deadline_at = $4, claimed_until = null where id = $1 and status = 'active'",
    [run.id, run.node_id, iso(due), deadline === null ? null : iso(deadline)]);
  const end = (reason: string) => d.db.query("update journey_runs set status = 'done', exit_reason = $2, ended_at = $3, claimed_until = null where id = $1 and status = 'active'", [run.id, reason, d.now().toISOString()]);

  for (let i = 0; i < MAX_STEPS; i++) {
    const now = d.now(), at = now.getTime();
    const node = findNode(graph, run.node_id);
    if (!node || node.type === "end") { await end("selesai"); return; }
    const [o] = await d.db.query<Order>(ORDER_SQL, [d.store, run.order_id]);
    if (!o) { await end("order hilang"); return; }
    let branch = "next";
    if (node.type === "wait") {
      if (!run.waiting) { await park(waitEnd(node.config, at, expiryOf(o, d.expiryMinutes))); return; }
    } else if (node.type === "wait_until") {
      const deadline = run.waiting && run.deadline_at ? new Date(run.deadline_at).getTime() : at + node.config.amount * UNITS[node.config.unit] * 60_000;
      if (await holds(d, run, o, node.config)) branch = "yes";
      else if (at >= deadline) branch = "timeout";
      else { await park(Math.min(deadline, at + POLL_MS), deadline); return; }
    } else if (node.type === "check") branch = (await holds(d, run, o, node.config)) ? "yes" : "no";
    else if (node.type === "split") branch = bucket(`s:${run.journey_id}:${node.id}:${run.phone}`) < node.config.percent ? "a" : "b";
    else if (isSend(node)) {
      const quiet = node.type === "webhook" ? quietUntil(at, s.quiet_from, s.quiet_to) : null;
      if (quiet) { await park(quiet); return; }
      // Cek terakhir tepat sebelum kirim: baru bayar, atau dihentikan dari dashboard.
      if (await exitFinished(d, now, run.id)) { out.exited++; return; }
      const [live] = await d.db.query<{ ok: boolean }>("select r.status = 'active' and s.sending_on ok from journey_runs r join journey_settings s on s.store_id = r.store_id where r.id = $1", [run.id]);
      if (!live?.ok) return;
      if (await send(d, s, run, o, node, now)) out.sent++;
    }
    const to = follow(graph, node.id, branch);
    if (!to) { await end("selesai"); return; }
    const moved = await d.db.query(
      "update journey_runs set node_id = $2, waiting = false, deadline_at = null, due_at = $3, claimed_until = $4 where id = $1 and status = 'active' returning id",
      [run.id, to, now.toISOString(), iso(at + CLAIM_MS)]);
    if (!moved.length) return;
    run = { ...run, node_id: to, waiting: false, deadline_at: null };
    out.steps++;
  }
}

export async function tick(d: TickDeps): Promise<TickResult> {
  const out: TickResult = { on: false, entered: 0, exited: 0, steps: 0, sent: 0 };
  const now = d.now();
  const [s] = await d.db.query<Settings>("update journey_settings set last_tick_at = $2 where store_id = $1 returning sending_on, quiet_from, quiet_to, daily_cap, webhook_url, webhook_secret", [d.store, now.toISOString()]);
  await scanEvents(d.db, d.store, now);
  out.exited = await exitFinished(d, now);
  await cancelStale(d, now);
  if (!s?.sending_on) return out;
  out.on = true;
  out.entered = await enter(d, now);

  const due = await d.db.query<Run>(
    `update journey_runs r set claimed_until = $3 where r.id in (
       select id from journey_runs where store_id = $1 and status = 'active' and due_at <= $2 and (claimed_until is null or claimed_until < $2)
        order by due_at limit ${BATCH} for update skip locked)
     returning r.id, r.journey_id, r.version, r.order_id, r.phone, r.node_id, r.waiting, r.deadline_at`, [d.store, now.toISOString(), iso(now.getTime() + CLAIM_MS)]);
  const graphs = new Map<string, Graph>();
  for (const run of due) {
    const key = `${run.journey_id}:${run.version}`;
    if (!graphs.has(key)) {
      const [v] = await d.db.query<{ graph: Graph }>("select graph from journey_versions where journey_id = $1 and version = $2", [run.journey_id, run.version]);
      graphs.set(key, v.graph);
    }
    // Satu run bermasalah tidak menahan yang lain; klaimnya habis sendiri lalu dicoba lagi.
    try { await advance(d, s, run, graphs.get(key)!, out); } catch (e) { console.error(`journey run ${run.id} gagal:`, e instanceof Error ? e.message : e); }
  }
  return out;
}
