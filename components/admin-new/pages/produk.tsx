import { connection } from "next/server";
import Link from "next/link";
import { db } from "@/lib/db/server";
import { listProducts } from "@/lib/admin/products";
import { listCategories } from "@/lib/admin/categories";
import { media } from "@/lib/admin/media";
import { BRANDS, BRAND_IDS, isBrand } from "@/lib/store/site";

const rupiah = (n: number) => "Rp" + Number(n).toLocaleString("id-ID");

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; kategori?: string; brand?: string }> }) {
  await connection(); // data admin selalu dibaca saat request
  const sp = await searchParams;
  const [rows, cats] = [await listProducts(db(), { q: sp.q, status: sp.status, brand: sp.brand, category: sp.kategori ? Number(sp.kategori) : undefined }), await listCategories(db())];
  const filtered = !!(sp.q || sp.kategori || sp.brand || sp.status);
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h1 className="h1">Produk</h1><p className="sub">{rows.length} produk{filtered ? " cocok dengan filter" : " di katalog toko"}.</p></div>
        <div className="flex flex-wrap gap-2"><Link href="/admin/impor" className="btn-2">Impor dari Shopee</Link><Link href="/admin/produk/baru" className="btn">Tambah produk</Link></div>
      </div>
      <form className="flex flex-wrap gap-2" role="search">
        <input name="q" type="search" defaultValue={sp.q} placeholder="Cari nama produk" aria-label="Cari nama produk" className="inp min-w-0 flex-[1_1_220px] md:max-w-xs" />
        <select name="kategori" defaultValue={sp.kategori ?? ""} aria-label="Kategori" className="inp flex-[1_1_130px] md:max-w-[200px]">
          <option value="">Semua kategori</option>
          {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select name="brand" defaultValue={sp.brand ?? ""} aria-label="Brand" className="inp flex-[1_1_130px] md:max-w-[150px]">
          <option value="">Semua brand</option>
          {BRAND_IDS.map((b) => <option key={b} value={b}>{BRANDS[b]}</option>)}
        </select>
        <select name="status" defaultValue={sp.status ?? ""} aria-label="Status" className="inp flex-[1_1_130px] md:max-w-[150px]">
          <option value="">Semua status</option>
          <option value="publish">Tampil</option>
          <option value="draft">Draft</option>
        </select>
        <button className="btn-2">Terapkan</button>
      </form>
      <div className="tblbox">
        <table className="tbl stack">
          <thead><tr><th>Produk</th><th className="text-right">Stok</th><th className="text-right">Harga</th><th className="text-right">Terjual</th><th className="text-right">Rating</th><th>Status</th><th>Live</th><th><span className="sr-only">Aksi</span></th></tr></thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id}>
                <td>
                  <div className="flex max-w-md items-center gap-3">
                    {p.image
                      ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={media(p.image)} alt="" loading="lazy" className="h-10 w-10 shrink-0 rounded-lg object-cover" />
                      : <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-zinc-100 text-[10px] text-zinc-500">{p.pending_images ? "antre" : "foto -"}</div>}
                    <div className="min-w-0"><Link href={`/admin/produk/${p.id}`} className="line-clamp-2 font-semibold hover:text-accent">{p.name}</Link><div className="text-xs text-zinc-500">{isBrand(p.brand) ? BRANDS[p.brand] : p.brand}</div></div>
                  </div>
                </td>
                <td data-l="Stok" className="text-right tabular-nums">{p.stock === null ? "Tak dibatasi" : p.stock === 0 ? <span className="font-semibold text-red-700">Habis</span> : p.stock}</td>
                <td data-l="Harga" className="text-right font-semibold whitespace-nowrap tabular-nums">{rupiah(p.price)}</td>
                <td data-l="Terjual" className="text-right tabular-nums">{Number(p.sold).toLocaleString("id-ID")}</td>
                <td data-l="Rating" className="text-right tabular-nums">{Number(p.rating) ? String(Number(p.rating)).replace(".", ",") : "-"}</td>
                <td data-l="Status"><span className={`badge ${p.status === "publish" ? "b-ok" : "b-mute"}`}>{p.status === "publish" ? "Tampil" : "Draft"}</span></td>
                <td data-l="Live" className="text-zinc-600">{p.live ? "Ya" : "-"}</td>
                <td className="text-right"><Link href={`/admin/produk/${p.id}`} className="btn-2 btn-sm" aria-label={`Ubah ${p.name}`}>Ubah</Link></td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={8} className="empty">{filtered ? <>Tidak ada produk yang cocok. <Link href="/admin/produk" className="font-semibold text-accent underline">Hapus filter</Link></> : "Belum ada produk. Impor dari Shopee atau tambah manual."}</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
