import { currentStore } from "@/lib/store/site";
import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db/server";
import { getRoutine } from "@/lib/admin/routines";
import { RoutineForm } from "@/components/admin-new/routine-form";

export default async function RoutinePage({ params }: { params: Promise<{ id: string }> }) {
  await connection(); // data admin selalu dibaca saat request
  const { id } = await params;
  const products = (await db().query<{ id: number; name: string }>("select id, name from products where store_id = $1 order by name", [currentStore().id])).map((p) => ({ id: Number(p.id), name: p.name }));
  let initial: Record<string, unknown> = { name: "", slug: "", desc: "", image: null, position: 0, concerns: [], types: [], steps: [] };
  if (id !== "baru") {
    const r = await getRoutine(db(), Number(id));
    if (!r) notFound();
    initial = { ...r, id: Number(r.id) };
  }
  return (
    <>
      <div><Link href="/admin/rutinitas" className="back"><span aria-hidden="true">←</span>Semua rutinitas</Link><h1 className="h1 mt-1">{id === "baru" ? "Tambah rutinitas" : `Ubah ${initial.name}`}</h1><p className="sub">Susun langkahnya dari atas ke bawah sesuai urutan pakai.</p></div>
      <RoutineForm initial={initial} products={products} />
    </>
  );
}
