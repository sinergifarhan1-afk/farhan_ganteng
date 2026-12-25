import { currentStore } from "@/lib/store/site";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { db } from "@/lib/db/server";
import { getReview } from "@/lib/admin/reviews";
import { ReviewForm } from "@/components/admin/review-form";
import { toJakartaInput } from "@/lib/time";
import NewPage from "@/components/admin-new/pages/ulasan-detail";

export default async function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
  if (currentStore().newAdmin) return <NewPage params={params} />;
  await connection(); // data admin selalu dibaca saat request
  const { id } = await params;
  const products = (await db().query<{ id: number; name: string }>("select id, name from products where store_id = $1 order by name", [currentStore().id])).map((p) => ({ id: Number(p.id), name: p.name }));
  let initial = { product_id: products[0]?.id ?? 0, name: "", rating: 5, text: "", photos: [] as string[], skin: "", variant: "", source: "", reviewed_at: null as string | null } as Record<string, unknown>;
  if (id !== "baru") {
    const r = await getReview(db(), Number(id));
    if (!r) notFound();
    initial = { ...r, id: Number(r.id), product_id: Number(r.product_id), reviewed_at: toJakartaInput(r.reviewed_at as string | null) };
  }
  return <div><h1 className="h1">{id === "baru" ? "Tambah ulasan" : "Ubah ulasan"}</h1><ReviewForm initial={initial} products={products} /></div>;
}
