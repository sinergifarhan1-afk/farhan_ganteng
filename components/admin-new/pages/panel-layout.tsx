import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin/session";
import { BottomNav, Nav } from "@/components/admin-new/nav";
import { ROLE_LABEL, type Role } from "@/lib/admin/roles";
import { logoutAction } from "@/app/admin/actions";
import { currentStore } from "@/lib/store/site";

async function Gate({ children }: { children: React.ReactNode }) {
  let email: string;
  let role: Role;
  // Sesi dibaca saat request. Tanpa ini Next membatalkan render (Date.now() saat prerender) di tengah query database.
  await connection();
  try {
    ({ email, role } = await requireAdmin());
  } catch {
    redirect("/admin/login");
  }
  const { label, popups = false, journeys = false } = currentStore();
  return (
    <>
      <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-zinc-200 bg-white px-4 md:px-5">
        <Link href="/admin" className="flex min-w-0 items-center gap-2.5">
          <span aria-hidden="true" className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-accent text-sm font-bold text-white">{label.slice(0, 1)}</span>
          <span className="truncate text-[15px] font-bold tracking-[-.01em]">{label}</span>
          <span className="hidden text-[13px] text-zinc-500 sm:inline">Admin toko</span>
        </Link>
        <div className="ml-auto flex min-w-0 items-center gap-2">
          <a href="/" target="_blank" className="btn-2 btn-sm hidden md:inline-flex">Lihat toko</a>
          <div className="hidden min-w-0 text-right leading-tight md:block">
            <div className="max-w-56 truncate text-xs font-semibold">{email}</div>
            <div className="text-xs text-zinc-500">{ROLE_LABEL[role]}</div>
          </div>
          <form action={logoutAction}><button className="btn-2 btn-sm">Keluar</button></form>
        </div>
      </header>
      <div className="flex">
        <aside className="sticky top-14 hidden h-[calc(100dvh-3.5rem)] w-52 shrink-0 overflow-y-auto border-r border-zinc-200 bg-white px-3 py-4 md:block"><Nav role={role} popups={popups} journeys={journeys} /></aside>
        <main className="flex min-w-0 flex-1 flex-col gap-5 p-4 pb-24 md:p-6">{children}</main>
      </div>
      <BottomNav role={role} />
    </>
  );
}

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-zinc-500">Memuat halaman admin…</div>}>
      <Gate>{children}</Gate>
    </Suspense>
  );
}
