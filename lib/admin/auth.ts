import { can, permForPath, type Perm, type Role } from "./roles";

export class AdminError extends Error {}

/** Email ada di daftar ADMIN_EMAILS (dipisah koma, tanpa beda huruf besar). */
export function isAdminEmail(email: string | null | undefined, list: string | undefined): boolean {
  if (!email) return false;
  return envAdmins(list).includes(email.trim().toLowerCase());
}

/** Email superadmin bawaan dari env ADMIN_EMAILS (huruf kecil, urut sesuai env). */
export const envAdmins = (list: string | undefined) => (list ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);

/** Inti requireAdmin: dapat diuji tanpa Next.js. Tanpa `perm`, cukup punya role apa pun. */
export async function requireAdminWith(
  getUser: () => Promise<{ email?: string | null } | null>,
  getRole: (email: string) => Promise<Role | null>,
  perm?: Perm,
): Promise<{ email: string; role: Role }> {
  const user = await getUser();
  const email = user?.email?.trim().toLowerCase();
  const role = email ? await getRole(email) : null;
  if (!email || !role) throw new AdminError("Tidak diizinkan. Silakan masuk sebagai admin.");
  if (perm && !can(role, perm)) throw new AdminError("Akun Anda tidak punya akses untuk tindakan ini.");
  return { email, role };
}

/** Keputusan proxy untuk /admin/*: login selalu boleh; tanpa role -> login; role tanpa hak halaman -> forbidden. */
export function adminGate(pathname: string, role: Role | null): "allow" | "login" | "forbidden" {
  if (pathname === "/admin/login" || pathname.startsWith("/admin/login/")) return "allow";
  if (!role) return "login";
  return can(role, permForPath(pathname)) ? "allow" : "forbidden";
}
