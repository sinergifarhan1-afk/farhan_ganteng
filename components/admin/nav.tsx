"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { can, permForPath, type Role } from "@/lib/admin/roles";

const ITEMS = [
  ["/admin/order", "Order"],
  ["/admin/follow-up-akun", "Follow Up Akun"],
  ["/admin/calon-pembeli", "Calon Pembeli"],
  ["/admin/tugas-cs", "Tugas CS"],
  ["/admin/produk", "Produk"],
  ["/admin/chat", "Chat"],
  ["/admin/perilaku", "Perilaku Pengunjung"],
  ["/admin/sesi-live", "Sesi Live"],
  ["/admin/kategori", "Kategori"],
  ["/admin/rutinitas", "Rutinitas"],
  ["/admin/ulasan", "Ulasan"],
  ["/admin/popup", "Pop-up dan Notifikasi"],
  ["/admin/journey", "Journey"],
  ["/admin/impor", "Impor dari Shopee"],
  ["/admin/pengaturan", "Pengaturan Toko"],
  ["/admin/pengaturan-checkout", "Pengaturan Checkout"],
  ["/admin/akun", "Akun Admin"],
  ["/admin/password", "Ganti Password"],
] as const;

/** Ikon garis 16px per menu (SVG path, stroke currentColor). */
const ICON: Record<string, string> = {
  "/admin/order": "M4 4h16v16H4z M8 9h8 M8 13h8 M8 17h5",
  "/admin/follow-up-akun": "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 20a8 8 0 0 1 16 0",
  "/admin/calon-pembeli": "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M3 19a6 6 0 0 1 12 0 M16 5a3 3 0 0 1 0 6 M18 19a6 6 0 0 0-3-5",
  "/admin/produk": "M4 7l8-4 8 4v10l-8 4-8-4z M4 7l8 4 8-4 M12 11v10",
  "/admin/chat": "M4 5h16v11H8l-4 4z",
  "/admin/perilaku": "M4 19V5 M4 19h16 M8 15l3-4 3 2 5-6",
  "/admin/sesi-live": "M12 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M7.5 7.5a6.4 6.4 0 0 0 0 9 M16.5 7.5a6.4 6.4 0 0 1 0 9",
  "/admin/kategori": "M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M13 13h7v7h-7z",
  "/admin/rutinitas": "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 7v5l3 2",
  "/admin/ulasan": "M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.6 6.7 19.4l1.2-6L3.4 9.3l6-.7z",
  "/admin/popup": "M6 16V11a6 6 0 0 1 12 0v5l2 2H4z M10 21h4",
  "/admin/journey": "M5 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4z M19 21a2 2 0 1 0 0-4 2 2 0 0 0 0 4z M7 5h8a3 3 0 0 1 0 7H9a3 3 0 0 0 0 7h8",
  "/admin/tugas-cs": "M5 4h14v16H5z M8 9l2 2 4-4 M8 16h8",
  "/admin/impor": "M12 4v11 M7 10l5 5 5-5 M4 20h16",
  "/admin/pengaturan": "M4 6h16 M4 12h16 M4 18h16 M8 4v4 M16 10v4 M10 16v4",
  "/admin/pengaturan-checkout": "M3 6h18v12H3z M3 10h18 M7 15h4",
  "/admin/akun": "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
  "/admin/password": "M6 11h12v9H6z M9 11V8a3 3 0 0 1 6 0v3",
};
const SECOND = new Set(["/admin/pengaturan", "/admin/pengaturan-checkout", "/admin/akun", "/admin/password"]);

/** Menu admin (sidebar gelap): hanya halaman yang boleh dibuka role ini. */
const JOURNEY = new Set(["/admin/journey", "/admin/tugas-cs"]);

export function Nav({ role, popups, journeys }: { role: Role; popups: boolean; journeys: boolean }) {
  const path = usePathname();
  const items = ITEMS.filter(([href]) => can(role, permForPath(href)) && (popups || href !== "/admin/popup") && (journeys || !JOURNEY.has(href)));
  const link = ([href, label]: (typeof ITEMS)[number]) => {
    const on = path === href || path.startsWith(href + "/");
    return (
      <Link key={href} href={href} aria-current={on ? "page" : undefined}
        className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${on ? "bg-white/10 font-medium text-white" : "text-zinc-400 hover:bg-white/5 hover:text-zinc-100"}`}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0"><path d={ICON[href] ?? "M4 12h16"} /></svg>
        <span className="truncate">{label}</span>
      </Link>
    );
  };
  return (
    <nav className="flex flex-col gap-0.5" aria-label="Menu admin">
      {items.filter(([h]) => !SECOND.has(h)).map(link)}
      <div className="my-3 border-t border-white/10" />
      {items.filter(([h]) => SECOND.has(h)).map(link)}
      <a href="/" target="_blank" className="mt-1 flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-zinc-400 hover:bg-white/5 hover:text-zinc-100">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 4h6v6 M20 4l-9 9 M18 14v6H4V6h6" /></svg>
        Lihat toko
      </a>
    </nav>
  );
}
