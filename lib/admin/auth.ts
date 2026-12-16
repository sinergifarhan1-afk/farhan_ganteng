export class AdminError extends Error {}

/** Email ada di daftar ADMIN_EMAILS (dipisah koma, tanpa beda huruf besar). */
export function isAdminEmail(email: string | null | undefined, list: string | undefined): boolean {
  if (!email) return false;
  const allowed = (list ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  return allowed.includes(email.trim().toLowerCase());
}

/** Inti requireAdmin: dapat diuji tanpa Next.js. */
export async function requireAdminWith(getUser: () => Promise<{ email?: string | null } | null>, list: string | undefined): Promise<{ email: string }> {
  const user = await getUser();
  if (!user || !isAdminEmail(user.email, list)) throw new AdminError("Tidak diizinkan. Silakan masuk sebagai admin.");
  return { email: user.email! };
}

/** Keputusan proxy untuk /admin/*: halaman login selalu boleh, selain itu hanya email admin. */
export function adminGate(pathname: string, email: string | null | undefined, list: string | undefined): "allow" | "login" {
  if (pathname === "/admin/login" || pathname.startsWith("/admin/login/")) return "allow";
  return isAdminEmail(email, list) ? "allow" : "login";
}
