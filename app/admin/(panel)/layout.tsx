import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin/session";
import { Nav } from "@/components/admin/nav";
import { ROLE_LABEL, type Role } from "@/lib/admin/roles";
import { logoutAction } from "../actions";
import { currentStore } from "@/lib/store/site";
import NewPanelLayout from "@/components/admin-new/pages/panel-layout";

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
  return (
    <div className="flex min-h-screen bg-[#101820]">
      <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col overflow-y-auto px-3 py-5 text-zinc-100">
        <div className="mb-6 flex items-center gap-2 px-3">
          <span aria-hidden="true" className="grid h-7 w-7 place-items-center rounded-lg bg-white text-sm font-bold text-[#101820]">{currentStore().label.slice(0, 1)}</span>
          <div className="min-w-0"><div className="truncate text-sm font-semibold">{currentStore().label}</div><div className="text-[11px] text-zinc-500">Admin toko</div></div>
        </div>
        <Nav role={role} popups={!!currentStore().popups} journeys={!!currentStore().journeys} />
        <form action={logoutAction} className="mt-auto flex items-center gap-3 border-t border-white/10 px-3 pt-4">
          <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/10 text-xs font-semibold uppercase">{email.slice(0, 2)}</span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs text-zinc-300">{email}</div>
            <div className="text-[11px] text-zinc-500">{ROLE_LABEL[role]}</div>
          </div>
          <button className="rounded-md px-2 py-1 text-xs text-zinc-400 hover:bg-white/5 hover:text-white">Keluar</button>
        </form>
      </aside>
      <main className="min-w-0 flex-1 bg-white p-6 lg:rounded-l-2xl lg:p-8">{children}</main>
    </div>
  );
}

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  if (currentStore().newAdmin) return <NewPanelLayout>{children}</NewPanelLayout>;
  return (
    <Suspense fallback={<div className="p-8 text-sm text-zinc-500">Memuat…</div>}>
      <Gate>{children}</Gate>
    </Suspense>
  );
}
