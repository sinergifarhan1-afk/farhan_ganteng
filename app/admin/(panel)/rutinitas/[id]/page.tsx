import { currentStore } from "@/lib/store/site";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { db } from "@/lib/db/server";
import { getRoutine } from "@/lib/admin/routines";
import { RoutineForm } from "@/components/admin/routine-form";
import NewPage from "@/components/admin-new/pages/rutinitas-detail";

export default async function RoutinePage({ params }: { params: Promise<{ id: string }> }) {
  if (currentStore().newAdmin) return <NewPage params={params} />;
  await connection(); // data admin selalu dibaca saat request
  const { id } = await params;
  const products = (await db().query<{ id: number; name: string }>("select id, name from products where store_id = $1 order by name", [currentStore().id])).map((p) => ({ id: Number(p.id), name: p.name }));
  let initial: Record<string, unknown> = { name: "", slug: "", desc: "", image: null, position: 0, concerns: [], types: [], steps: [] };
  if (id !== "baru") {
    const r = await getRoutine(db(), Number(id));
    if (!r) notFound();
    initial = { ...r, id: Number(r.id) };
  }
  return <div><h1 className="h1">{id === "baru" ? "Tambah rutinitas" : "Ubah rutinitas"}</h1><RoutineForm initial={initial} products={products} /></div>;
}
