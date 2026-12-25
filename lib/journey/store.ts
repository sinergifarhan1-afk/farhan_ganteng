/** Kelola journey dari dashboard: draf, tayang, berhenti, hasil, tugas CS, dan kotak masuk pop-up. */
import { isIP } from "node:net";
import { z } from "zod";
import type { Db } from "@/lib/db/sql";
import { VISITOR } from "./contacts";
import { draftSchema, settingsSchema, UNPAID_TEMPLATE, validate, type Draft, type JourneySettings, type Problem } from "./graph";

export interface JourneyRow {
  id: number; name: string; draft: Draft; settings: JourneySettings; live_version: number | null; entry_open: boolean; changed: boolean;
  active: number; done: number; exited: number;
}
const gone = () => new Error("Journey tidak ditemukan. Muat ulang halaman.");
const nameSchema = z.string().trim().min(1, "Nama journey wajib diisi").max(80, "Nama journey maksimal 80 huruf");

export async function listJourneys(db: Db, store: string, id?: number): Promise<JourneyRow[]> {
  const rows = await db.query<JourneyRow>(
    `select j.id, j.name, j.draft, j.settings, j.live_version, j.entry_open,
            coalesce(v.graph <> j.draft or v.settings <> j.settings, true) changed,
            coalesce(r.active, 0)::int active, coalesce(r.done, 0)::int done, coalesce(r.exited, 0)::int exited
       from journeys j left join journey_versions v on v.journey_id = j.id and v.version = j.live_version
       left join (select journey_id, count(*) filter (where status = 'active') active, count(*) filter (where status = 'done') done,
                         count(*) filter (where status = 'exited') exited from journey_runs where store_id = $1 group by 1) r on r.journey_id = j.id
      where j.store_id = $1 and ($2::bigint is null or j.id = $2) order by j.id`, [store, id ?? null]);
  return rows.map((r) => ({ ...r, id: Number(r.id) }));
}

export async function createJourney(db: Db, store: string, name: string, draft: Draft = UNPAID_TEMPLATE): Promise<number> {
  const [r] = await db.query<{ id: number }>("insert into journeys (store_id, name, draft, settings) values ($1, $2, $3::text::jsonb, $4::text::jsonb) returning id",
    [store, nameSchema.parse(name), JSON.stringify(draftSchema.parse(draft)), JSON.stringify(settingsSchema.parse({}))]);
  return Number(r.id);
}

export async function saveDraft(db: Db, store: string, id: number, input: { name: string; draft: unknown; settings: unknown }): Promise<Problem[]> {
  const draft = draftSchema.parse(input.draft);
  const rows = await db.query("update journeys set name = $3, draft = $4::text::jsonb, settings = $5::text::jsonb, updated_at = now() where store_id = $1 and id = $2 returning id",
    [store, id, nameSchema.parse(input.name), JSON.stringify(draft), JSON.stringify(settingsSchema.parse(input.settings))]);
  if (!rows.length) throw gone();
  return validate(draft).problems;
}

/** Tayangkan draf tersimpan sebagai versi baru. Pelanggan yang sedang berjalan tetap memakai versi lamanya. */
export async function publish(db: Db, store: string, id: number, by: string): Promise<number> {
  return db.tx(async (t) => {
    const [j] = await t.query<{ draft: Draft; settings: JourneySettings; entry_open: boolean }>("select draft, settings, entry_open from journeys where store_id = $1 and id = $2 for update", [store, id]);
    if (!j) throw gone();
    const { graph, problems } = validate(j.draft);
    if (problems.length) throw new Error(`Belum bisa ditayangkan: ${problems[0].message}.`);
    const [v] = await t.query<{ version: number }>(
      `insert into journey_versions (journey_id, version, graph, settings, published_by)
       select $1, coalesce(max(version), 0) + 1, $2::text::jsonb, $3::text::jsonb, $4 from journey_versions where journey_id = $1 returning version`,
      [id, JSON.stringify(graph), JSON.stringify(j.settings), by]);
    // Pintu masuk dibuka mulai sekarang: order sebelum ini tidak ikut masuk.
    await t.query("update journeys set draft = $3::text::jsonb, live_version = $4, open_since = case when entry_open then open_since else now() end, entry_open = true, updated_at = now() where store_id = $1 and id = $2",
      [store, id, JSON.stringify(graph), v.version]);
    return v.version;
  });
}

/** Tutup: tidak ada yang masuk lagi, yang sudah di dalam tetap jalan. Buka lagi: hanya event sejak dibuka. */
export async function setEntry(db: Db, store: string, id: number, open: boolean): Promise<void> {
  const rows = await db.query(
    `update journeys set open_since = case when $3 and not entry_open then now() else open_since end, entry_open = $3, updated_at = now()
      where store_id = $1 and id = $2 and (not $3 or live_version is not null) returning id`, [store, id, open]);
  if (!rows.length) throw new Error("Tayangkan journey ini dulu.");
}

/** Tutup pintu masuk, keluarkan semua orang, dan batalkan pesan yang belum terkirim. */
export async function stopAll(db: Db, store: string, id: number): Promise<number> {
  return db.tx(async (t) => {
    if (!(await t.query("update journeys set entry_open = false, updated_at = now() where store_id = $1 and id = $2 returning id", [store, id])).length) throw gone();
    const rows = await t.query("update journey_runs set status = 'exited', exit_reason = 'dihentikan', ended_at = now(), claimed_until = null where store_id = $1 and journey_id = $2 and status = 'active' returning id", [store, id]);
    await t.query("update journey_messages m set status = 'cancelled', detail = 'dihentikan', updated_at = now() from journey_runs r where r.id = m.run_id and m.store_id = $1 and r.journey_id = $2 and m.status = 'pending'", [store, id]);
    return rows.length;
  });
}

export async function deleteJourney(db: Db, store: string, id: number): Promise<void> {
  const rows = await db.query("delete from journeys where store_id = $1 and id = $2 and live_version is null returning id", [store, id]);
  if (!rows.length) throw new Error("Journey yang pernah tayang tidak bisa dihapus supaya hasilnya tetap ada. Tutup pintu masuknya saja.");
}

export interface Controls { sending_on: boolean; quiet_from: number; quiet_to: number; daily_cap: number; webhook_url: string; has_secret: boolean; last_tick_at: string | null }
export async function getControls(db: Db, store: string): Promise<Controls> {
  const [r] = await db.query<Controls>("select sending_on, quiet_from, quiet_to, daily_cap, webhook_url, webhook_secret <> '' has_secret, last_tick_at from journey_settings where store_id = $1", [store]);
  return r ?? { sending_on: false, quiet_from: 21, quiet_to: 8, daily_cap: 3, webhook_url: "", has_secret: false, last_tick_at: null };
}

/** Hanya https ke nama domain publik: server toko tidak boleh dipakai menjangkau jaringan dalam. */
export function isPublicHook(v: string): boolean {
  let u: URL;
  try { u = new URL(v); } catch { return false; }
  const host = u.hostname.replace(/^\[|\]$/g, "").replace(/\.$/, "");
  return u.protocol === "https:" && !u.username && !u.password && (!u.port || u.port === "443") && !isIP(host) && host.includes(".") && !/\.(local|internal|localhost|home|lan|arpa)$/i.test(host);
}
const hour = z.number().int().min(0).max(23);
const controlsSchema = z.object({
  quiet_from: hour, quiet_to: hour, daily_cap: z.number().int().min(1, "Batas harian minimal 1").max(20, "Batas harian maksimal 20"),
  webhook_url: z.string().trim().max(500).refine((v) => v === "" || isPublicHook(v), "Alamat n8n harus https dan memakai nama domain"),
  /** Kosong berarti rahasia lama dipertahankan. */
  webhook_secret: z.string().trim().max(200).default(""),
});
export async function saveControls(db: Db, store: string, input: unknown): Promise<void> {
  const c = controlsSchema.parse(input);
  await db.query(
    `insert into journey_settings (store_id, quiet_from, quiet_to, daily_cap, webhook_url, webhook_secret) values ($1, $2, $3, $4, $5, $6)
     on conflict (store_id) do update set quiet_from = excluded.quiet_from, quiet_to = excluded.quiet_to, daily_cap = excluded.daily_cap, webhook_url = excluded.webhook_url,
       webhook_secret = case when excluded.webhook_secret = '' then journey_settings.webhook_secret else excluded.webhook_secret end, updated_at = now()`,
    [store, c.quiet_from, c.quiet_to, c.daily_cap, c.webhook_url, c.webhook_secret]);
}
/** Rahasia untuk penjadwal, dibuat database saat baris pengaturan pertama kali ada. */
export async function tickSecret(db: Db, store: string): Promise<string> {
  await db.query("insert into journey_settings (store_id) values ($1) on conflict do nothing", [store]);
  return (await db.query<{ tick_secret: string }>("select tick_secret from journey_settings where store_id = $1", [store]))[0].tick_secret;
}
export async function setSending(db: Db, store: string, on: boolean): Promise<void> {
  await db.query("insert into journey_settings (store_id, sending_on) values ($1, $2) on conflict (store_id) do update set sending_on = excluded.sending_on, updated_at = now()", [store, on]);
}

export interface NodeStat { node_id: string; here: number; sent: number; seen: number; clicked: number; failed: number }
export interface Results { groups: { group: "journey" | "holdout"; people: number; paid: number; revenue: number }[]; nodes: NodeStat[] }
export async function results(db: Db, store: string, id: number): Promise<Results> {
  const groups = await db.query<Results["groups"][number]>(
    `select case when r.status = 'holdout' then 'holdout' else 'journey' end "group", count(*)::int people,
            count(*) filter (where o.payment_status in ('paid', 'cod'))::int paid, coalesce(sum(o.total) filter (where o.payment_status in ('paid', 'cod')), 0)::float8 revenue
       from journey_runs r join orders o on o.id = r.order_id where r.store_id = $1 and r.journey_id = $2 group by 1 order by 1 desc`, [store, id]);
  const nodes = await db.query<NodeStat>(
    `select node_id, sum(here)::int here, sum(sent)::int sent, sum(seen)::int seen, sum(clicked)::int clicked, sum(failed)::int failed from (
       select node_id, 1 here, 0 sent, 0 seen, 0 clicked, 0 failed from journey_runs where store_id = $1 and journey_id = $2 and status = 'active'
       union all select m.node_id, 0, (m.status not in ('skipped', 'cancelled', 'failed', 'unclear'))::int, (m.status in ('shown', 'clicked', 'closed', 'done'))::int,
                        (m.status = 'clicked')::int, (m.status in ('failed', 'unclear', 'skipped'))::int
                   from journey_messages m join journey_runs r on r.id = m.run_id where m.store_id = $1 and r.journey_id = $2) x group by 1`, [store, id]);
  return { groups, nodes };
}

export interface CsTask { id: number; title: string; note: string; phone: string; customer_name: string; order_code: string; total: number; created_at: string }
export async function openTasks(db: Db, store: string): Promise<CsTask[]> {
  const rows = await db.query<CsTask>(
    `select m.id, m.payload->>'title' title, m.payload->>'note' note, m.phone, o.customer_name, o.order_code, o.total::float8 total, m.created_at
       from journey_messages m join journey_runs r on r.id = m.run_id join orders o on o.id = r.order_id
       join journey_versions v on v.journey_id = r.journey_id and v.version = r.version
      where m.store_id = $1 and m.channel = 'cs_task' and m.status = 'pending'
        and not (v.settings->'stops' ? 'paid' and o.payment_status in ('paid', 'cod')) and not (v.settings->'stops' ? 'closed' and o.payment_status in ('failed', 'refunded'))
      order by m.id limit 200`, [store]);
  return rows.map((r) => ({ ...r, id: Number(r.id) }));
}
export async function finishTask(db: Db, store: string, id: number, by: string): Promise<void> {
  const rows = await db.query("update journey_messages set status = 'done', detail = $3, updated_at = now() where store_id = $1 and id = $2 and channel = 'cs_task' and status = 'pending' returning id", [store, id, by]);
  if (!rows.length) throw new Error("Tugas ini sudah selesai atau dibatalkan.");
}

export interface InboxPopup { id: number; title: string; body: string; button: string; link: string }
/** Pop-up tertua yang belum dilihat pengunjung ini. Status order dicek lagi supaya yang baru bayar tidak ditagih. */
export async function inbox(db: Db, store: string, visitor: string): Promise<InboxPopup | null> {
  if (!VISITOR.test(visitor)) return null;
  const [r] = await db.query<{ id: number; payload: Omit<InboxPopup, "id"> }>(
    `select m.id, m.payload from contact_links l join journey_runs r on r.order_id = l.order_id and r.store_id = l.store_id
       join journey_messages m on m.run_id = r.id
       join journey_settings s on s.store_id = m.store_id and s.sending_on
       join orders o on o.id = r.order_id
       join journey_versions v on v.journey_id = r.journey_id and v.version = r.version
      where l.store_id = $1 and l.visitor_id = $2 and m.channel = 'popup' and m.status = 'pending' and m.created_at > now() - interval '7 days'
        and not (v.settings->'stops' ? 'paid' and o.payment_status in ('paid', 'cod')) and not (v.settings->'stops' ? 'closed' and o.payment_status in ('failed', 'refunded'))
      order by m.id limit 1`, [store, visitor]);
  return r ? { id: Number(r.id), title: r.payload.title, body: r.payload.body, button: r.payload.button, link: r.payload.link } : null;
}

const FROM = { shown: ["pending"], clicked: ["pending", "shown"], closed: ["pending", "shown"] } as const;
export type PopupReport = keyof typeof FROM;
export const isPopupReport = (v: unknown): v is PopupReport => typeof v === "string" && Object.hasOwn(FROM, v);
/** Hanya browser yang terhubung ke penerimanya yang bisa mengubah status pesan itu. */
export async function report(db: Db, store: string, visitor: string, id: number, what: PopupReport): Promise<boolean> {
  if (!VISITOR.test(visitor) || !Number.isSafeInteger(id)) return false;
  const rows = await db.query(
    `update journey_messages m set status = $4, updated_at = now() from contact_links l join journey_runs r on r.order_id = l.order_id
      where m.id = $3 and m.store_id = $1 and m.channel = 'popup' and r.id = m.run_id and l.store_id = $1 and l.visitor_id = $2 and m.status = any($5::text[]) returning m.id`,
    [store, visitor, id, what, [...FROM[what]]]);
  return rows.length > 0;
}
