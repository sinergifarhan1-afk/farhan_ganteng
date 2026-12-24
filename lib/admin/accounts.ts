import type { Db } from "@/lib/db/sql";
import { envAdmins } from "./auth";
import { isRole, type Role } from "./roles";
import { currentStore } from "@/lib/store/site";

/** Akun admin terpisah per toko: email yang sama bisa punya role berbeda (atau tidak ada) di tiap toko. */
export interface AdminAccount { email: string; role: Role; fixed: boolean }

const here = (store?: string) => store ?? currentStore().id;

const ensured = new WeakSet<Db>();
/** Server produksi tidak menjalankan migrasi saat deploy: buat tabel bila belum ada (sama dengan migrasi 20261217000004 & 20261224000001). */
export async function ensureAdminUsersTable(db: Db) {
  if (ensured.has(db)) return;
  await db.query(`create table if not exists admin_users (
    email text not null check (email = lower(email)),
    role text not null check (role in ('superadmin', 'supervisor', 'cs')),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  )`);
  await db.query("alter table admin_users enable row level security");
  await db.query("alter table admin_users add column if not exists store_id text not null default 'reglow'");
  const [pk] = await db.query<{ n: number }>(
    `select count(*)::int n from information_schema.key_column_usage
      where table_name = 'admin_users' and constraint_name = 'admin_users_pkey' and column_name = 'store_id'`,
  );
  if (!pk?.n) {
    await db.query("alter table admin_users drop constraint if exists admin_users_pkey");
    await db.query("alter table admin_users add primary key (store_id, email)");
  }
  ensured.add(db);
}

const norm = (email: string) => String(email ?? "").trim().toLowerCase();

/** Role email di toko ini: ADMIN_EMAILS selalu superadmin; selain itu dari admin_users toko ini; null bila tidak terdaftar. */
export async function roleOf(db: Db, email: string, envList: string | undefined, store?: string): Promise<Role | null> {
  const e = norm(email);
  if (!e) return null;
  if (envAdmins(envList).includes(e)) return "superadmin";
  try {
    await ensureAdminUsersTable(db);
    const [r] = await db.query<{ role: string }>("select role from admin_users where store_id = $1 and email = $2", [here(store), e]);
    return r && isRole(r.role) ? r.role : null;
  } catch (err) {
    if (/admin_users/.test(String((err as Error).message))) return null; // tabel belum dibuat
    throw err;
  }
}

export async function listAccounts(db: Db, envList: string | undefined, store?: string): Promise<AdminAccount[]> {
  await ensureAdminUsersTable(db);
  const env = envAdmins(envList);
  const rows = await db.query<{ email: string; role: string }>(
    "select email, role from admin_users where store_id = $1 order by created_at, email", [here(store)]);
  return [
    ...env.map((email) => ({ email, role: "superadmin" as Role, fixed: true })),
    ...rows.filter((r) => !env.includes(r.email) && isRole(r.role)).map((r) => ({ email: r.email, role: r.role as Role, fixed: false })),
  ];
}

export async function saveAccount(db: Db, input: { email: string; role: Role }, envList: string | undefined, store?: string) {
  const email = norm(input.email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Email tidak valid.");
  if (!isRole(input.role)) throw new Error("Role tidak valid.");
  if (envAdmins(envList).includes(email)) throw new Error("Akun ini superadmin dari ADMIN_EMAILS dan tidak bisa diubah di sini.");
  await ensureAdminUsersTable(db);
  await db.query(
    `insert into admin_users (store_id, email, role) values ($1, $2, $3)
     on conflict (store_id, email) do update set role = excluded.role, updated_at = now()`,
    [here(store), email, input.role],
  );
  return email;
}

export async function removeAccount(db: Db, email: string, envList: string | undefined, actor: string, store?: string) {
  const e = norm(email);
  if (envAdmins(envList).includes(e)) throw new Error("Akun ini superadmin dari ADMIN_EMAILS dan tidak bisa dihapus di sini.");
  if (e === norm(actor)) throw new Error("Anda tidak bisa menghapus akun Anda sendiri.");
  await ensureAdminUsersTable(db);
  await db.query("delete from admin_users where store_id = $1 and email = $2", [here(store), e]);
}
