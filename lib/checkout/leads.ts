/**
 * Calon pembeli: formulir checkout yang sudah diisi disimpan otomatis (sebelum "Buat Pesanan"),
 * lalu ditandai "jadi beli" begitu order dengan nomor WhatsApp yang sama masuk.
 */
import type { Db } from "@/lib/db/sql";
import { buildLines, normalizePhone, type CheckoutProduct } from "./pricing";

export type LeadStatus = "open" | "contacted" | "ordered";
export const LEAD_STATUSES: LeadStatus[] = ["open", "contacted", "ordered"];

export interface LeadItem { id: string; name: string; price: number; qty: number }

export interface LeadRow {
  id: number;
  lead_id: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  address: string;
  district_label: string;
  note: string;
  items: LeadItem[];
  subtotal: number;
  status: LeadStatus;
  order_code: string;
  utm: Record<string, string>;
  created_at: Date;
  updated_at: Date;
}

/**
 * Tabel dibuat otomatis bila belum ada. Server toko di luar Supabase tidak menjalankan file migrasi saat deploy,
 * jadi tanpa ini halaman Calon Pembeli error sampai migrasi 20261216000009 dijalankan manual. Isinya sama dengan migrasi itu.
 */
const ENSURE_SQL = `
create table if not exists checkout_leads (
  id bigint generated always as identity primary key,
  lead_id text not null unique,
  customer_name text not null default '',
  customer_phone text not null default '',
  customer_email text not null default '',
  address text not null default '',
  district_label text not null default '',
  note text not null default '',
  items jsonb not null default '[]',
  subtotal bigint not null default 0,
  status text not null default 'open' check (status in ('open', 'contacted', 'ordered')),
  order_code text not null default '',
  utm jsonb not null default '{}',
  store_id text not null default 'reglow',
  ip text not null default '',
  ua text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists checkout_leads_status_updated on checkout_leads (status, updated_at desc);
create index if not exists checkout_leads_phone on checkout_leads (customer_phone);
alter table checkout_leads enable row level security;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then revoke all on checkout_leads from anon; end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then revoke all on checkout_leads from authenticated; end if;
end $$;`;

let ensured = false;
/** Sekali per proses; cek murah lewat to_regclass sebelum membuat. */
export async function ensureLeadsTable(db: Db): Promise<void> {
  if (ensured) return;
  const [r] = await db.query<{ t: string | null }>(`select to_regclass('public.checkout_leads')::text t`);
  if (!r?.t) {
    for (const stmt of splitSql(ENSURE_SQL)) await db.query(stmt);
  }
  ensured = true;
}

/** Pisah per pernyataan; blok do $$ … $$ tetap utuh. */
function splitSql(sql: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inDollar = false;
  for (const line of sql.split("\n")) {
    cur += line + "\n";
    if ((line.match(/\$\$/g) ?? []).length % 2 === 1) inDollar = !inDollar;
    if (!inDollar && line.trim().endsWith(";")) { out.push(cur.trim()); cur = ""; }
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

/** Order dengan nomor WhatsApp sama dalam rentang ini dianggap berasal dari calon pembeli yang sama. */
const MATCH_HOURS = 48;

const str = (v: unknown, max: number) => String(v ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, max);
const oneLine = (v: unknown, max: number) => str(v, max).replace(/\s+/g, " ");

function row(r: Record<string, unknown>): LeadRow {
  return { ...r, id: Number(r.id), subtotal: Number(r.subtotal) } as unknown as LeadRow;
}

export type SaveLeadResult = { saved: true } | { saved: false; reason: string };

/** Simpan / perbarui data formulir. Hanya disimpan bila nomor WhatsApp valid (tanpa itu tidak bisa dihubungi). */
export async function saveLead(
  db: Db,
  products: Record<string, CheckoutProduct>,
  input: Record<string, unknown>,
  client: { ip: string; ua: string; store?: string },
): Promise<SaveLeadResult> {
  await ensureLeadsTable(db);
  if (str(input.website, 200) !== "") return { saved: false, reason: "honeypot" };
  const leadId = str(input.lead_id, 64);
  if (!/^[A-Za-z0-9-]{16,64}$/.test(leadId)) return { saved: false, reason: "lead_id" };
  const phone = normalizePhone(input.phone);
  if (!/^08\d{7,12}$/.test(phone)) return { saved: false, reason: "phone" };

  const items: LeadItem[] = buildLines(products, input.items).map((l) => ({ id: l.product.id, name: l.product.name, price: l.product.price, qty: l.qty }));
  const subtotal = items.reduce((n, i) => n + i.price * i.qty, 0);
  const utm: Record<string, string> = {};
  for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "utm_id", "rg_px", "fbclid", "ttclid"]) {
    const v = oneLine(input[k], 300);
    if (v) utm[k] = v;
  }

  const v = {
    name: oneLine(input.name, 100),
    email: oneLine(input.email, 100),
    address: str(input.address, 500),
    district: oneLine(input.district_label, 255),
    note: str(input.note, 500),
  };

  // Sudah ada order dengan nomor ini baru-baru ini: langsung tercatat "jadi beli".
  const [ord] = await db.query<{ order_code: string }>(
    `select order_code from orders where customer_phone = $1 and created_at > now() - make_interval(hours => $2)
      order by id desc limit 1`,
    [phone, MATCH_HOURS],
  );

  await db.query(
    `insert into checkout_leads (lead_id, customer_name, customer_phone, customer_email, address, district_label, note,
                                 items, subtotal, utm, ip, ua, status, order_code, store_id)
     values ($1, $2, $3, $4, $5, $6, $7, $8::text::jsonb, $9, $10::text::jsonb, $11, $12, $13, $14, $16)
     on conflict (lead_id) do update set
       customer_name = excluded.customer_name, customer_phone = excluded.customer_phone,
       customer_email = excluded.customer_email, address = excluded.address,
       district_label = excluded.district_label, note = excluded.note,
       items = case when jsonb_array_length(excluded.items) > 0 then excluded.items else checkout_leads.items end,
       subtotal = case when jsonb_array_length(excluded.items) > 0 then excluded.subtotal else checkout_leads.subtotal end,
       utm = checkout_leads.utm || excluded.utm, ip = excluded.ip, ua = excluded.ua,
       -- Order lama (lebih dari MATCH_HOURS) di perangkat yang sama: ini belanja baru, mulai lagi dari "belum beli".
       status = case when excluded.status = 'ordered' then 'ordered'
                     when checkout_leads.status = 'ordered' then 'open' else checkout_leads.status end,
       order_code = case when excluded.status = 'ordered' then excluded.order_code
                         when checkout_leads.status = 'ordered' then '' else checkout_leads.order_code end,
       created_at = case when checkout_leads.status = 'ordered' then now() else checkout_leads.created_at end,
       updated_at = now()
     where checkout_leads.status <> 'ordered' or checkout_leads.updated_at < now() - make_interval(hours => $15)`,
    [
      leadId, v.name, phone, v.email, v.address, v.district, v.note, JSON.stringify(items), subtotal, JSON.stringify(utm),
      client.ip.slice(0, 64), client.ua.slice(0, 400), ord ? "ordered" : "open", ord?.order_code ?? "", MATCH_HOURS, client.store || "reglow",
    ],
  );
  return { saved: true };
}

/** Dipanggil setelah order tersimpan: calon pembeli dengan nomor sama ditandai "jadi beli". */
export async function markLeadsOrdered(db: Db, phone: string, orderCode: string): Promise<number> {
  await ensureLeadsTable(db);
  const rows = await db.query(
    `update checkout_leads set status = 'ordered', order_code = $2, updated_at = now()
      where customer_phone = $1 and status <> 'ordered' and updated_at > now() - make_interval(hours => $3)
      returning id`,
    [normalizePhone(phone), orderCode, MATCH_HOURS],
  );
  return rows.length;
}

export interface LeadQuery { status?: string; search?: string; page?: number; perPage?: number; /** Hanya calon pembeli toko ini (kosong = semua). */ store?: string }

/** Jumlah calon pembeli per status untuk tab filter; kunci "all" = semua. */
export async function leadCounts(db: Db, store?: string): Promise<Record<string, number>> {
  await ensureLeadsTable(db);
  const rows = await db.query<{ s: string; n: number }>("select status s, count(*)::int n from checkout_leads where $1::text is null or store_id = $1 group by 1", [store || null]);
  const out: Record<string, number> = { all: 0 };
  for (const r of rows) { out[r.s] = Number(r.n); out.all += Number(r.n); }
  return out;
}

export async function queryLeads(db: Db, q: LeadQuery): Promise<{ total: number; rows: LeadRow[] }> {
  await ensureLeadsTable(db);
  const where: string[] = ["true"];
  const params: unknown[] = [];
  if (q.status && (LEAD_STATUSES as string[]).includes(q.status)) { params.push(q.status); where.push(`status = $${params.length}`); }
  if (q.store) { params.push(q.store); where.push(`store_id = $${params.length}`); }
  if (q.search) {
    params.push(`%${q.search.replace(/[\\%_]/g, (c) => "\\" + c)}%`);
    const n = params.length;
    where.push(`(customer_name ilike $${n} or customer_phone ilike $${n} or address ilike $${n} or district_label ilike $${n} or order_code ilike $${n})`);
  }
  const w = where.join(" and ");
  const perPage = Math.max(1, Math.trunc(q.perPage ?? 30));
  const page = Math.max(1, Math.trunc(q.page ?? 1));
  const [c] = await db.query<{ n: number }>(`select count(*)::int n from checkout_leads where ${w}`, params);
  const rows = await db.query(
    `select id, lead_id, customer_name, customer_phone, customer_email, address, district_label, note, items, subtotal,
            status, order_code, utm, created_at, updated_at
       from checkout_leads where ${w} order by updated_at desc, id desc limit ${perPage} offset ${(page - 1) * perPage}`,
    params,
  );
  return { total: Number(c.n), rows: rows.map(row) };
}

/** Jumlah per status, 30 hari terakhir (untuk kartu ringkasan admin). */
export async function leadStats(db: Db, store?: string): Promise<Record<LeadStatus, number>> {
  await ensureLeadsTable(db);
  const [r] = await db.query<Record<LeadStatus, number>>(
    `select count(*) filter (where status = 'open')::int open,
            count(*) filter (where status = 'contacted')::int contacted,
            count(*) filter (where status = 'ordered')::int ordered
       from checkout_leads where updated_at > now() - interval '30 days' and ($1::text is null or store_id = $1)`,
    [store || null],
  );
  return { open: Number(r.open), contacted: Number(r.contacted), ordered: Number(r.ordered) };
}

/** Admin menandai sudah / belum dihubungi. Status "jadi beli" tidak bisa diubah manual. */
export async function setLeadContacted(db: Db, id: number, contacted: boolean): Promise<void> {
  await ensureLeadsTable(db);
  const rows = await db.query(
    `update checkout_leads set status = $2 where id = $1 and status <> 'ordered' returning id`,
    [id, contacted ? "contacted" : "open"],
  );
  if (!rows.length) throw new Error("Calon pembeli tidak ditemukan atau sudah jadi beli.");
}

/** Link WhatsApp (wa.me) dari nomor 08xx. */
export function waLink(phone: string, text = ""): string {
  const n = normalizePhone(phone).replace(/^0/, "62");
  return `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
