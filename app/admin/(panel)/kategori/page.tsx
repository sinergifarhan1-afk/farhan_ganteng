import { db } from "@/lib/db/server";
import { listCategories } from "@/lib/admin/categories";
import { CategoryEditor } from "@/components/admin/category-editor";

export default async function CategoriesPage() {
  const rows = (await listCategories(db())).map((c) => ({ ...c, id: Number(c.id) }));
  return (
    <div>
      <h1 className="h1">Kategori</h1>
      <CategoryEditor rows={rows} />
    </div>
  );
}
