import { connection } from "next/server";
import { db } from "@/lib/db/server";
import { listCategories } from "@/lib/admin/categories";
import { CategoryEditor } from "@/components/admin/category-editor";
import NewPage from "@/components/admin-new/pages/kategori";
import { currentStore } from "@/lib/store/site";

export default async function CategoriesPage() {
  if (currentStore().newAdmin) return <NewPage />;
  await connection(); // data admin selalu dibaca saat request
  const rows = (await listCategories(db())).map((c) => ({ ...c, id: Number(c.id) }));
  return (
    <div>
      <h1 className="h1">Kategori</h1>
      <CategoryEditor rows={rows} />
    </div>
  );
}
