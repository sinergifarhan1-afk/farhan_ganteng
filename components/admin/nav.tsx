"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { can, permForPath, type Role } from "@/lib/admin/roles";

const ITEMS = [
  ["/admin/order", "Order"],
  ["/admin/follow-up-akun", "Follow Up Akun"],
  ["/admin/calon-pembeli", "Calon Pembeli"],
  ["/admin/produk", "Produk"],
  ["/admin/chat", "Chat"],
  ["/admin/perilaku", "Perilaku Pengunjung"],
  ["/admin/sesi-live", "Sesi Live"],
  ["/admin/kategori", "Kategori"],
  ["/admin/rutinitas", "Rutinitas"],
  ["/admin/ulasan", "Ulasan"],
  ["/admin/impor", "Impor dari Shopee"],
  ["/admin/pengaturan", "Pengaturan Toko"],
  ["/admin/pengaturan-checkout", "Pengaturan Checkout"],
  ["/admin/akun", "Akun Admin"],
  ["/admin/password", "Ganti Password"],
] as const;

/** Menu admin: hanya halaman yang boleh dibuka role ini. */
export function Nav({ role }: { role: Role }) {
  const path = usePathname();
  return (
    <nav className="flex flex-col gap-1">
      {ITEMS.filter(([href]) => can(role, permForPath(href))).map(([href, label]) => {
        const on = path === href || path.startsWith(href + "/");
        return (
          <Link key={href} href={href} className={`rounded-md px-3 py-2 text-sm ${on ? "bg-brand/10 font-medium text-brand" : "text-zinc-700 hover:bg-zinc-100"}`}>
            {label}
          </Link>
        );
      })}
      <a href="/" target="_blank" className="mt-2 rounded-md px-3 py-2 text-sm text-zinc-500 hover:bg-zinc-100">Lihat toko ↗</a>
    </nav>
  );
}
