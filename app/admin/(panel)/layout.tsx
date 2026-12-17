import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin/session";
import { Nav } from "@/components/admin/nav";
import { ROLE_LABEL, type Role } from "@/lib/admin/roles";
import { logoutAction } from "../actions";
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
  return (
    <div className="flex min-h-screen">
      <aside className="w-56 shrink-0 border-r border-zinc-200 bg-white p-4">
        <div className="mb-6"><div className="text-lg font-bold">Admin Toko</div><div className="text-xs text-zinc-500">{currentStore().label}</div></div>
        <Nav role={role} />
        <form action={logoutAction} className="mt-8 border-t border-zinc-200 pt-4">
          <div className="truncate text-xs text-zinc-500">{email}</div>
          <div className="mb-2 text-xs font-medium text-zinc-700">{ROLE_LABEL[role]}</div>
          <button className="text-sm text-zinc-600 hover:text-brand">Keluar</button>
        </form>
      </aside>
      <main className="min-w-0 flex-1 p-6 lg:p-8">{children}</main>
    </div>
  );
}

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-zinc-500">Memuat…</div>}>
      <Gate>{children}</Gate>
    </Suspense>
  );
}
