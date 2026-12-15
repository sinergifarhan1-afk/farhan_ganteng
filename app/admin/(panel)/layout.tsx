import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin/session";
import { Nav } from "@/components/admin/nav";
import { logoutAction } from "../actions";

async function Gate({ children }: { children: React.ReactNode }) {
  let email: string;
  try {
    ({ email } = await requireAdmin());
  } catch {
    redirect("/admin/login");
  }
  return (
    <div className="flex min-h-screen">
      <aside className="w-56 shrink-0 border-r border-zinc-200 bg-white p-4">
        <div className="mb-6 text-lg font-bold">Reglow Admin</div>
        <Nav />
        <form action={logoutAction} className="mt-8 border-t border-zinc-200 pt-4">
          <div className="mb-2 truncate text-xs text-zinc-500">{email}</div>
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
