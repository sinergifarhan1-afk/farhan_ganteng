import { createHash } from "node:crypto";
import { z } from "zod";
import type { Db } from "@/lib/db/sql";
import { fromJakartaInput, toJakartaInput } from "@/lib/time";
import { isSafeLink, LINK_HELP } from "./link";
import { eventRuleOf, impossible, PAGE_KEYS, TRIGGER_KEYS, TRIGGERS, type RuleFields } from "./rules";
import { ensurePushTables } from "./schema";

export const MAX_POPUPS = 30;

/** Isi formulir admin. Waktu dalam format datetime-local WIB. */
export interface PopupInput extends RuleFields {
  name: string;
  enabled: boolean;
  priority: number;
  title: string;
  body: string;
  image: string | null;
  button_label: string;
  button_link: string;
  ask_push: boolean;
  starts_at: string | null;
  ends_at: string | null;
  frequency: "session" | "days";
  freq_days: number;
  stop_on_click: boolean;
}
export interface PopupStats { shown: number; clicked: number; closed: number }
export interface PopupRow extends PopupInput, PopupStats { id: number }

const time = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/, "Tanggal tidak valid").nullable();
/** Path di bucket publik (hasil unggah). Alamat luar tidak diterima. */
export const imagePath = z.string().max(300).regex(/^(?!.*\.\.)[A-Za-z0-9][A-Za-z0-9/_.-]*$/, "Gambar tidak valid").nullable();

const schema = z.object({
  name: z.string().trim().min(1, "Isi nama pop-up").max(60, "Nama maksimal 60 karakter"),
  enabled: z.boolean(),
  priority: z.number({ error: "Prioritas harus angka" }).int("Prioritas harus angka bulat").min(0, "Prioritas 0 sampai 100").max(100, "Prioritas 0 sampai 100"),
  title: z.string().trim().max(80, "Judul maksimal 80 karakter"),
  body: z.string().trim().max(300, "Teks maksimal 300 karakter"),
  image: imagePath,
  button_label: z.string().trim().max(30, "Tulisan tombol maksimal 30 karakter"),
  button_link: z.string().trim().max(500, "Tautan maksimal 500 karakter"),
  ask_push: z.boolean(),
  starts_at: time,
  ends_at: time,
  trigger_type: z.enum(TRIGGER_KEYS, "Pemicu tidak dikenal"),
  trigger_value: z.number({ error: "Angka pemicu tidak valid" }).int("Angka pemicu harus bulat"),
  event_name: z.string().max(40),
  event_count: z.number({ error: "Jumlah kejadian harus angka" }),
  event_not: z.string().max(40),
  event_product: z.string().max(200),
  pages: z.array(z.enum(PAGE_KEYS, "Jenis halaman tidak dikenal")).max(PAGE_KEYS.length),
  device: z.enum(["all", "phone", "desktop"]),
  visitor: z.enum(["all", "new", "returning"]),
  cart: z.enum(["all", "empty", "filled"]),
  frequency: z.enum(["session", "days"]),
  freq_days: z.number({ error: "Jumlah hari harus angka" }).int("Jumlah hari harus bulat").min(1, "Jumlah hari 1 sampai 365").max(365, "Jumlah hari 1 sampai 365"),
  stop_on_click: z.boolean(),
});

const COLUMNS = [
  "name", "enabled", "priority", "title", "body", "image", "button_label", "button_link", "ask_push", "starts_at", "ends_at",
  "trigger_type", "trigger_value", "event_name", "event_count", "event_not", "event_product", "pages", "device", "visitor", "cart", "frequency", "freq_days", "stop_on_click",
] as const;

/** Simpan pop-up baru (id null) atau ubah yang ada di toko ini. Mengembalikan id-nya. */
export async function savePopup(db: Db, storeId: string, id: number | null, input: PopupInput): Promise<number> {
  const v = schema.parse(input);
  const t = TRIGGERS[v.trigger_type];
  if (!t.unit) v.trigger_value = 0;
  if (v.trigger_type !== "event") Object.assign(v, { event_name: "", event_count: 1, event_not: "", event_product: "" });
  if (v.trigger_value < t.min || v.trigger_value > t.max) throw new Error(`Pemicu "${t.label}" diisi ${t.min} sampai ${t.max} ${t.unit}.`);
  const never = impossible(v);
  if (never) throw new Error(never);
  if (v.enabled && !v.title) throw new Error("Isi judul dulu sebelum pop-up diaktifkan.");
  if (!!v.button_label !== !!v.button_link) throw new Error("Tombol butuh tulisan dan tautan. Isi keduanya, atau kosongkan keduanya.");
  if (v.button_link && !isSafeLink(v.button_link)) throw new Error(LINK_HELP);
  const starts = fromJakartaInput(v.starts_at), ends = fromJakartaInput(v.ends_at);
  if (starts && ends && Date.parse(ends) <= Date.parse(starts)) throw new Error("Waktu selesai harus setelah waktu mulai.");
  await ensurePushTables(db);
  if (v.event_product) {
    const [found] = await db.query("select 1 from products where store_id = $1 and slug = $2", [storeId, v.event_product]);
    if (!found) throw new Error("Produk untuk event ini tidak ada di toko. Pilih produk lain.");
  }
  const row = { ...v, pages: [...new Set(v.pages)], starts_at: starts, ends_at: ends };
  const values = COLUMNS.map((c) => row[c]);
  const cast = (c: string, i: number) => `$${i + 2}${c === "pages" ? "::text[]" : c.endsWith("_at") ? "::timestamptz" : ""}`;
  if (id === null) {
    const [n] = await db.query<{ n: number }>("select count(*)::int n from store_popups where store_id = $1", [storeId]);
    if (Number(n.n) >= MAX_POPUPS) throw new Error(`Maksimal ${MAX_POPUPS} pop-up per toko. Hapus yang sudah tidak dipakai dulu.`);
    const [r] = await db.query<{ id: string }>(`insert into store_popups (store_id, ${COLUMNS.join(", ")}) values ($1, ${COLUMNS.map(cast).join(", ")}) returning id`, [storeId, ...values]);
    return Number(r.id);
  }
  const [r] = await db.query<{ id: string }>(
    `update store_popups set ${COLUMNS.map((c, i) => `${c} = ${cast(c, i)}`).join(", ")}, updated_at = now() where store_id = $1 and id = $${COLUMNS.length + 2} returning id`,
    [storeId, ...values, id],
  );
  if (!r) throw new Error("Pop-up tidak ditemukan. Muat ulang halaman.");
  return Number(r.id);
}

export async function togglePopup(db: Db, storeId: string, id: number, enabled: boolean): Promise<void> {
  await ensurePushTables(db);
  const [r] = await db.query<{ title: string }>("select title from store_popups where store_id = $1 and id = $2", [storeId, id]);
  if (!r) throw new Error("Pop-up tidak ditemukan. Muat ulang halaman.");
  if (enabled && !r.title) throw new Error("Isi judul dulu sebelum pop-up diaktifkan.");
  await db.query("update store_popups set enabled = $3, updated_at = now() where store_id = $1 and id = $2", [storeId, id, enabled]);
}

/** Sakelar satu toko. Belum pernah diatur = aktif. */
export async function popupsOn(db: Db, storeId: string): Promise<boolean> {
  await ensurePushTables(db);
  const [r] = await db.query<{ popups_on: boolean }>("select popups_on from store_popup_settings where store_id = $1", [storeId]);
  return r?.popups_on ?? true;
}

/** Mematikan semua pop-up toko sekaligus tanpa mengubah status masing-masing. */
export async function setPopupsOn(db: Db, storeId: string, on: boolean): Promise<void> {
  await ensurePushTables(db);
  await db.query(
    "insert into store_popup_settings (store_id, popups_on) values ($1, $2) on conflict (store_id) do update set popups_on = excluded.popups_on, updated_at = now()",
    [storeId, on],
  );
}

/** Pilihan produk untuk saringan event. */
export const productChoices = (db: Db, storeId: string) =>
  db.query<{ slug: string; name: string }>("select slug, name from products where store_id = $1 and status = 'publish' order by name", [storeId]);

export async function deletePopup(db: Db, storeId: string, id: number): Promise<void> {
  await ensurePushTables(db);
  await db.query("delete from store_popups where store_id = $1 and id = $2", [storeId, id]);
}

type Raw = Omit<PopupRow, "id" | "starts_at" | "ends_at"> & { id: string; starts_at: Date | string | null; ends_at: Date | string | null };

/** Semua pop-up toko, urut dari yang didahulukan, dengan jumlah tampil/klik/tutup sejak dibuat. */
export async function listPopups(db: Db, storeId: string): Promise<PopupRow[]> {
  await ensurePushTables(db);
  const rows = await db.query<Raw>(
    `select p.*, coalesce(s.shown, 0)::int shown, coalesce(s.clicked, 0)::int clicked, coalesce(s.closed, 0)::int closed
     from store_popups p left join (select popup_id, sum(shown) shown, sum(clicked) clicked, sum(closed) closed from popup_stats group by 1) s on s.popup_id = p.id
     where p.store_id = $1 order by p.priority desc, p.id`,
    [storeId],
  );
  return rows.map((r) => ({
    ...(Object.fromEntries(COLUMNS.map((c) => [c, r[c]])) as unknown as PopupInput),
    id: Number(r.id), starts_at: toJakartaInput(r.starts_at), ends_at: toJakartaInput(r.ends_at),
    shown: Number(r.shown), clicked: Number(r.clicked), closed: Number(r.closed),
  }));
}

/** Pop-up aktif beserta jadwalnya (belum disaring waktu), aman untuk disimpan di cache. */
export type ActivePopup = Awaited<ReturnType<typeof activePopups>>[number];

export async function activePopups(db: Db, storeId: string, mediaUrl: (path: string) => string) {
  if (!(await popupsOn(db, storeId))) return [];
  const rows = await db.query<Raw>("select * from store_popups where store_id = $1 and enabled and title <> '' order by priority desc, id", [storeId]);
  const ms = (v: Date | string | null) => (v ? new Date(v).getTime() : null);
  return rows.map((r) => ({
    id: Number(r.id),
    // Isi berubah = dianggap pop-up baru bagi yang sudah pernah melihatnya. Mengubah aturan saja tidak mengulang.
    version: createHash("sha256").update(JSON.stringify([r.title, r.body, r.image, r.button_label, r.button_link])).digest("hex").slice(0, 10),
    priority: r.priority, title: r.title, body: r.body, image: r.image ? mediaUrl(r.image) : "",
    button_label: r.button_label, button_link: r.button_link, ask_push: r.ask_push,
    trigger: r.trigger_type, trigger_value: r.trigger_value, event: r.trigger_type === "event" ? eventRuleOf(r) : null, pages: r.pages, device: r.device, visitor: r.visitor, cart: r.cart,
    frequency: r.frequency, freq_days: r.freq_days, stop_on_click: r.stop_on_click,
    starts: ms(r.starts_at), ends: ms(r.ends_at),
  }));
}

/** Bentuk untuk browser: hanya yang sedang dalam jadwal, jadi promo yang belum mulai tidak bocor. */
export function publicPopups(list: ActivePopup[], now: number) {
  return list.filter((p) => (p.starts === null || now >= p.starts) && (p.ends === null || now < p.ends)).map(({ starts: _s, ends: _e, ...p }) => { void _s; void _e; return p; });
}

const COUNTERS = { shown: "shown", click: "clicked", close: "closed" } as const;
export type PopupEvent = keyof typeof COUNTERS;
export const isPopupEvent = (v: unknown): v is PopupEvent => typeof v === "string" && Object.prototype.hasOwnProperty.call(COUNTERS, v);

/** Tambah satu hitungan harian (WIB). Tidak menyimpan siapa yang melihat. Pop-up toko lain diabaikan. */
export async function countPopup(db: Db, storeId: string, id: number, event: PopupEvent): Promise<void> {
  await ensurePushTables(db);
  const c = COUNTERS[event];
  await db.query(
    `insert into popup_stats (popup_id, day, ${c}) select id, (now() at time zone 'Asia/Jakarta')::date, 1 from store_popups where id = $1 and store_id = $2
     on conflict (popup_id, day) do update set ${c} = popup_stats.${c} + 1`,
    [id, storeId],
  );
}
