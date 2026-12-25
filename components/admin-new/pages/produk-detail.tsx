import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db/server";
import { getProductForEdit } from "@/lib/admin/products";
import { listCategories } from "@/lib/admin/categories";
import { toJakartaInput } from "@/lib/time";
import { ProductForm, type ProductFormValue } from "@/components/admin-new/product-form";


export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  await connection(); // data admin selalu dibaca saat request
  const { id } = await params;
  const cats = (await listCategories(db())).map((c) => ({ id: Number(c.id), name: c.name }));
  const empty: ProductFormValue = {
    name: "", title: "", slug: "", status: "publish", brand: "reglow", excerpt: "", description: "", price: 0, price_original: 0, stock: null, weight: null,
    flash_price: 0, flash_end: null, bpom: "", rgc_id: "", rating: 0, sold: 0, badges: [], favorite: false, live: false,
    live_order: 0, sort_order: 0, categories: [], variants: [], images: [],
  };
  let initial = empty;
  if (id !== "baru") {
    const p = await getProductForEdit(db(), Number(id));
    if (!p) notFound();
    initial = {
      ...empty, ...(p as unknown as ProductFormValue), id: Number(p.id), rating: Number(p.rating), price: Number(p.price),
      flash_end: toJakartaInput((p as { flash_end?: string | Date | null }).flash_end ?? null), badges: (p.badges as string[]) ?? [],
    };
  }
  return (
    <>
      <div><Link href="/admin/produk" className="back"><span aria-hidden="true">←</span>Semua produk</Link><h1 className="h1 mt-1">{id === "baru" ? "Tambah produk" : `Ubah ${initial.name}`}</h1><p className="sub">Perubahan baru tampil di toko setelah disimpan.</p></div>
      <ProductForm initial={initial} categories={cats} />
    </>
  );
}
