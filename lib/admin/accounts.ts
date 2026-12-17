import type { Db } from "@/lib/db/sql";
import { envAdmins } from "./auth";
import { isRole, type Role } from "./roles";

export interface AdminAccount { email: string; role: Role; fixed: boolean }

const ensured = new WeakSet<Db>();
/** Server produksi tidak menjalankan migrasi saat deploy: buat tabel bila belum ada (sama dengan migrasi 20261217000004). */
export async function ensureAdminUsersTable(db: Db) {
  if (ensured.has(db)) return;
  await db.query(`create table if not exists admin_users (
    email text primary key check (email = lower(email)),
    role text not null check (role in ('superadmin', 'supervisor', 'cs')),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  )`);
  await db.query("alter table admin_users enable row level security");
  ensured.add(db);
}

const norm = (email: string) => String(email ?? "").trim().toLowerCase();

/** Role email: ADMIN_EMAILS selalu superadmin; selain itu dari tabel admin_users; null bila tidak terdaftar. */
export async function roleOf(db: Db, email: string, envList: string | undefined): Promise<Role | null> {
  const e = norm(email);
  if (!e) return null;
  if (envAdmins(envList).includes(e)) return "superadmin";
  try {
    const [r] = await db.query<{ role: string }>("select role from admin_users where email = $1", [e]);
    return r && isRole(r.role) ? r.role : null;
  } catch (err) {
    if (/admin_users/.test(String((err as Error).message))) return null; // tabel belum dibuat
    throw err;
  }
}

export async function listAccounts(db: Db, envList: string | undefined): Promise<AdminAccount[]> {
  await ensureAdminUsersTable(db);
  const env = envAdmins(envList);
  const rows = await db.query<{ email: string; role: string }>("select email, role from admin_users order by created_at, email");
  return [
    ...env.map((email) => ({ email, role: "superadmin" as Role, fixed: true })),
    ...rows.filter((r) => !env.includes(r.email) && isRole(r.role)).map((r) => ({ email: r.email, role: r.role as Role, fixed: false })),
  ];
}

export async function saveAccount(db: Db, input: { email: string; role: Role }, envList: string | undefined) {
  const email = norm(input.email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Email tidak valid.");
  if (!isRole(input.role)) throw new Error("Role tidak valid.");
  if (envAdmins(envList).includes(email)) throw new Error("Akun ini superadmin dari ADMIN_EMAILS dan tidak bisa diubah di sini.");
  await ensureAdminUsersTable(db);
  await db.query(
    `insert into admin_users (email, role) values ($1, $2)
     on conflict (email) do update set role = excluded.role, updated_at = now()`,
    [email, input.role],
  );
  return email;
}

export async function removeAccount(db: Db, email: string, envList: string | undefined, actor: string) {
  const e = norm(email);
  if (envAdmins(envList).includes(e)) throw new Error("Akun ini superadmin dari ADMIN_EMAILS dan tidak bisa dihapus di sini.");
  if (e === norm(actor)) throw new Error("Anda tidak bisa menghapus akun Anda sendiri.");
  await ensureAdminUsersTable(db);
  await db.query("delete from admin_users where email = $1", [e]);
}
