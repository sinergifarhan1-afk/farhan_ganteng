"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  ["/admin/order", "Order"],
  ["/admin/calon-pembeli", "Calon Pembeli"],
  ["/admin/produk", "Produk"],
  ["/admin/sesi-live", "Sesi Live"],
  ["/admin/kategori", "Kategori"],
  ["/admin/rutinitas", "Rutinitas"],
  ["/admin/ulasan", "Ulasan"],
  ["/admin/impor", "Impor dari Shopee"],
  ["/admin/pengaturan", "Pengaturan Toko"],
  ["/admin/pengaturan-checkout", "Pengaturan Checkout"],
] as const;

export function Nav() {
  const path = usePathname();
  return (
    <nav className="flex flex-col gap-1">
      {ITEMS.map(([href, label]) => {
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
