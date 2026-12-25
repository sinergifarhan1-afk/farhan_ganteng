import { connection } from "next/server";
import { db } from "@/lib/db/server";
import { listCategories } from "@/lib/admin/categories";
import { CategoryEditor } from "@/components/admin-new/category-editor";

export default async function CategoriesPage() {
  await connection(); // data admin selalu dibaca saat request
  const rows = (await listCategories(db())).map((c) => ({ ...c, id: Number(c.id) }));
  return (
    <>
      <div><h1 className="h1">Kategori</h1><p className="sub">Urutan di sini sama dengan urutan di menu toko.</p></div>
      <CategoryEditor rows={rows} />
    </>
  );
}
