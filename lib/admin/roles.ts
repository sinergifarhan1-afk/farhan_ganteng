import { currentStore } from "@/lib/store/site";

/** Role admin toko dan hak aksesnya. Murni (tanpa DB/Next) agar bisa dipakai proxy, server, dan klien. */
export const ROLES = ["superadmin", "supervisor", "cs"] as const;
export type Role = (typeof ROLES)[number];

export type Perm = "orders" | "leads" | "reviews" | "live" | "chat" | "catalog" | "store" | "checkout" | "accounts" | "analytics";

export const ROLE_LABEL: Record<Role, string> = { superadmin: "Superadmin", supervisor: "Supervisor", cs: "CS" };

const PERMS: Record<Role, readonly Perm[]> = {
  superadmin: ["orders", "leads", "reviews", "live", "chat", "catalog", "store", "checkout", "accounts", "analytics"],
  supervisor: ["orders", "leads", "reviews", "live", "chat", "catalog", "store", "analytics"],
  cs: ["orders", "leads", "reviews", "live", "chat"],
};

export const isRole = (v: unknown): v is Role => typeof v === "string" && (ROLES as readonly string[]).includes(v);

export function can(role: Role, perm: Perm | "any"): boolean {
  return perm === "any" || PERMS[role].includes(perm);
}

/** Prefiks halaman admin -> hak akses. Halaman yang tidak terdaftar hanya untuk superadmin. */
const PATHS: [string, Perm | "any"][] = [
  ["/admin/password", "any"],
  ["/admin/order", "orders"],
  ["/admin/follow-up-akun", "orders"],
  ["/admin/calon-pembeli", "leads"],
  ["/admin/ulasan", "reviews"],
  ["/admin/sesi-live", "live"],
  ["/admin/chat", "chat"],
  ["/admin/perilaku", "analytics"],
  ["/admin/produk", "catalog"],
  ["/admin/kategori", "catalog"],
  ["/admin/rutinitas", "catalog"],
  ["/admin/impor", "catalog"],
  ["/admin/popup", "store"],
  ["/admin/journey", "store"],
  ["/admin/tugas-cs", "orders"],
  ["/admin/pengaturan-checkout", "checkout"],
  ["/admin/pengaturan", "store"],
  ["/admin/akun", "accounts"],
];

export function permForPath(pathname: string): Perm | "any" {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (path === "/admin") return "any";
  if (path === "/admin/menu" && currentStore().newAdmin) return "any"; // halaman ini hanya ada di desain admin baru
  for (const [prefix, perm] of PATHS) if (path === prefix || path.startsWith(prefix + "/")) return perm;
  return "accounts";
}

/** Halaman pertama setelah login atau saat membuka halaman yang tidak boleh. */
export const homeFor = (role: Role) => (can(role, "catalog") ? "/admin/produk" : "/admin/order");
