import { connection } from "next/server";
import Link from "next/link";
import { db } from "@/lib/db/server";
import { listRoutines } from "@/lib/admin/routines";
import NewPage from "@/components/admin-new/pages/rutinitas";
import { currentStore } from "@/lib/store/site";

export default async function RoutinesPage() {
  if (currentStore().newAdmin) return <NewPage />;
  await connection(); // data admin selalu dibaca saat request
  const rows = await listRoutines(db());
  return (
    <div>
      <div className="mb-5 flex items-center justify-between"><h1 className="text-2xl font-bold">Rutinitas</h1><Link href="/admin/rutinitas/baru" className="btn">Tambah rutinitas</Link></div>
      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-zinc-50 text-left text-zinc-600"><tr><th className="p-3">Nama</th><th className="p-3">Langkah</th></tr></thead>
          <tbody>
            {rows.map((r) => <tr key={r.id} className="border-t border-zinc-100"><td className="p-3"><Link className="font-medium hover:text-brand" href={`/admin/rutinitas/${r.id}`}>{r.name}</Link></td><td className="p-3">{r.steps}</td></tr>)}
            {!rows.length && <tr><td colSpan={2} className="p-6 text-center text-zinc-500">Belum ada rutinitas. Rutinitas dipakai di tab Rutinitas dan kuis kulit.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
