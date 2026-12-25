import { currentStore } from "@/lib/store/site";
import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db/server";
import { getReview } from "@/lib/admin/reviews";
import { ReviewForm } from "@/components/admin-new/review-form";
import { toJakartaInput } from "@/lib/time";

export default async function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
  await connection(); // data admin selalu dibaca saat request
  const { id } = await params;
  const products = (await db().query<{ id: number; name: string }>("select id, name from products where store_id = $1 order by name", [currentStore().id])).map((p) => ({ id: Number(p.id), name: p.name }));
  let initial = { product_id: products[0]?.id ?? 0, name: "", rating: 5, text: "", photos: [] as string[], skin: "", variant: "", source: "", reviewed_at: null as string | null } as Record<string, unknown>;
  if (id !== "baru") {
    const r = await getReview(db(), Number(id));
    if (!r) notFound();
    initial = { ...r, id: Number(r.id), product_id: Number(r.product_id), reviewed_at: toJakartaInput(r.reviewed_at as string | null) };
  }
  return (
    <>
      <div><Link href="/admin/ulasan" className="back"><span aria-hidden="true">←</span>Semua ulasan</Link><h1 className="h1 mt-1">{id === "baru" ? "Tambah ulasan" : "Ubah ulasan"}</h1><p className="sub">Untuk ulasan asli dari marketplace yang belum ikut terimpor.</p></div>
      <ReviewForm initial={initial} products={products} />
    </>
  );
}
