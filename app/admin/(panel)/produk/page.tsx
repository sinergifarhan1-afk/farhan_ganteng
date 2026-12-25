import { connection } from "next/server";
import Link from "next/link";
import { db } from "@/lib/db/server";
import { listProducts } from "@/lib/admin/products";
import { listCategories } from "@/lib/admin/categories";
import { media } from "@/lib/admin/media";
import { BRANDS, BRAND_IDS, isBrand } from "@/lib/store/site";
import NewPage from "@/components/admin-new/pages/produk";
import { currentStore } from "@/lib/store/site";

const rupiah = (n: number) => "Rp" + Number(n).toLocaleString("id-ID");

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; kategori?: string; brand?: string }> }) {
  if (currentStore().newAdmin) return <NewPage searchParams={searchParams} />;
  await connection(); // data admin selalu dibaca saat request
  const sp = await searchParams;
  const [rows, cats] = [await listProducts(db(), { q: sp.q, status: sp.status, brand: sp.brand, category: sp.kategori ? Number(sp.kategori) : undefined }), await listCategories(db())];
  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Produk</h1>
        <Link href="/admin/produk/baru" className="btn">Tambah produk</Link>
      </div>
      <form className="mb-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={sp.q} placeholder="Cari nama produk" aria-label="Cari nama produk" className="inp max-w-xs" />
        <select name="kategori" defaultValue={sp.kategori ?? ""} aria-label="Kategori" className="inp max-w-[200px]">
          <option value="">Semua kategori</option>
          {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select name="brand" defaultValue={sp.brand ?? ""} aria-label="Brand" className="inp max-w-[140px]">
          <option value="">Semua brand</option>
          {BRAND_IDS.map((b) => <option key={b} value={b}>{BRANDS[b]}</option>)}
        </select>
        <select name="status" defaultValue={sp.status ?? ""} aria-label="Status" className="inp max-w-[140px]">
          <option value="">Semua status</option>
          <option value="publish">Tampil</option>
          <option value="draft">Draft</option>
        </select>
        <button className="btn-2">Terapkan</button>
      </form>
      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-zinc-50 text-left text-zinc-600">
            <tr>
              <th className="p-3">Foto</th><th className="p-3">Nama</th><th className="p-3">Brand</th><th className="p-3">Harga</th><th className="p-3">Stok</th>
              <th className="p-3">Terjual</th><th className="p-3">Rating</th><th className="p-3">Status</th><th className="p-3">Live</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} className="border-t border-zinc-100 hover:bg-zinc-50">
                <td className="p-3">
                  {p.image
                    ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={media(p.image)} alt="" className="h-10 w-10 rounded object-cover" />
                    : <div className="flex h-10 w-10 items-center justify-center rounded bg-zinc-100 text-[10px] text-zinc-500">{p.pending_images ? "antre" : "—"}</div>}
                </td>
                <td className="max-w-md p-3"><Link href={`/admin/produk/${p.id}`} className="font-medium hover:text-brand">{p.name}</Link></td>
                <td className="p-3">{isBrand(p.brand) ? BRANDS[p.brand] : p.brand}</td>
                <td className="p-3 whitespace-nowrap">{rupiah(p.price)}</td>
                <td className="p-3">{p.stock === null ? "∞" : p.stock === 0 ? <span className="text-red-700">Habis</span> : p.stock}</td>
                <td className="p-3">{Number(p.sold).toLocaleString("id-ID")}</td>
                <td className="p-3">{Number(p.rating) || "—"}</td>
                <td className="p-3"><span className={`rounded px-2 py-0.5 text-xs ${p.status === "publish" ? "bg-green-50 text-green-800" : "bg-zinc-100 text-zinc-600"}`}>{p.status === "publish" ? "Tampil" : "Draft"}</span></td>
                <td className="p-3">{p.live ? "✓" : ""}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={9} className="p-6 text-center text-zinc-500">Belum ada produk. Impor dari Shopee atau tambah manual.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-zinc-500">{rows.length} produk</p>
    </div>
  );
}
