"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteProductsAction, saveProductAction } from "@/app/admin/actions";
import { fromJakartaInput } from "@/lib/time";
import { ImageUpload, Notice, slugify, Thumb, useAction } from "./ui";
import { BRANDS, BRAND_IDS, type Brand } from "@/lib/store/site";

type Variant = { id?: number; name: string; price: number | null; stock: number | null; weight?: number | null; sku?: string | null; shopee_variation_id?: string | null };
export type ProductFormValue = {
  id?: number; name: string; slug: string; status: "publish" | "draft"; brand?: Brand; title?: string | null; excerpt?: string | null; description?: string | null;
  price: number; price_original: number; stock: number | null; weight: number | null; flash_price: number; flash_end: string | null;
  bpom?: string | null; sku?: string | null; rgc_id?: string | null; rating: number; sold: number; badges: string[]; favorite: boolean; live: boolean;
  live_order: number; sort_order: number; categories: number[]; variants: Variant[]; images: string[];
};

const num = (v: string) => (v === "" ? null : Number(v));

export function ProductForm({ initial, categories }: { initial: ProductFormValue; categories: { id: number; name: string }[] }) {
  const [v, setV] = useState(initial);
  const { pending, msg, exec } = useAction();
  const router = useRouter();
  const set = <K extends keyof ProductFormValue>(k: K, val: ProductFormValue[K]) => setV((s) => ({ ...s, [k]: val }));
  const setVariant = (i: number, patch: Partial<Variant>) => set("variants", v.variants.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const move = <T,>(arr: T[], i: number, d: number) => { const a = [...arr]; const j = i + d; if (j < 0 || j >= a.length) return a; [a[i], a[j]] = [a[j], a[i]]; return a; };

  return (
    <form className="flex flex-col gap-5" onSubmit={(e) => {
      e.preventDefault();
      exec(() => saveProductAction({ ...v, flash_end: fromJakartaInput(v.flash_end) }), (id) => { if (!v.id && id) router.replace(`/admin/produk/${id}`); });
    }}>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-5">
        <section className="card space-y-4">
          <h2 className="h2">Info produk</h2>
          <div>
            <label className="lbl" htmlFor="name">Nama produk</label>
            <input id="name" className="inp" required value={v.name} onChange={(e) => setV((s) => ({ ...s, name: e.target.value, slug: s.id || s.slug !== slugify(s.name) ? s.slug : slugify(e.target.value) }))} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="lbl" htmlFor="slug">Slug (alamat)</label>
              <input id="slug" className="inp" required pattern="[a-z0-9-]+" value={v.slug} onChange={(e) => set("slug", e.target.value)} />
              <p className="hint">Link produk: /#/p/{v.slug || "slug"}</p>
            </div>
          </div>
          <div>
            <label className="lbl" htmlFor="title">Judul singkat di toko</label>
            <input id="title" className="inp" maxLength={60} value={v.title ?? ""} onChange={(e) => set("title", e.target.value)} placeholder="Contoh: Serum Bikin Flek Pudar dalam 14 Hari" />
            <p className="hint">Tampil di kartu &amp; halaman produk. Maksimal ±40 huruf agar tidak terpotong. Kosong = pakai nama lengkap. Impor Shopee tidak menimpa judul ini.</p>
          </div>
          <div>
            <label className="lbl" htmlFor="excerpt">Ringkasan</label>
            <textarea id="excerpt" className="inp" rows={2} value={v.excerpt ?? ""} onChange={(e) => set("excerpt", e.target.value)} />
          </div>
          <div>
            <label className="lbl" htmlFor="description">Deskripsi (HTML)</label>
            <textarea id="description" className="inp font-mono text-xs" rows={10} value={v.description ?? ""} onChange={(e) => set("description", e.target.value)} />
          </div>
        </section>

      <section className="card">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="h2 mb-0">Foto</h2>
          <ImageUpload folder="products" multiple label="Tambah foto" onUploaded={(p) => setV((s) => ({ ...s, images: [...s.images, p] }))} />
        </div>
        <div className="flex flex-wrap gap-3">
          {v.images.map((p, i) => (
            <div key={p} className="space-y-1">
              <Thumb path={p} onRemove={() => set("images", v.images.filter((x) => x !== p))} />
              <div className="text-center text-xs text-zinc-500">{i ? `Urutan ${i + 1}` : "Foto utama"}</div>
              <div className="flex justify-center gap-1">
                <button type="button" className="btn-2 btn-sm px-2" disabled={i === 0} aria-label={`Geser foto ${i + 1} ke kiri`} onClick={() => set("images", move(v.images, i, -1))}>←</button>
                <button type="button" className="btn-2 btn-sm px-2" disabled={i === v.images.length - 1} aria-label={`Geser foto ${i + 1} ke kanan`} onClick={() => set("images", move(v.images, i, 1))}>→</button>
              </div>
            </div>
          ))}
          {!v.images.length && <p className="text-sm text-zinc-500">Belum ada foto. Foto pertama jadi foto utama.</p>}
        </div>
      </section>

      <section className="card">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="h2 mb-0">Varian</h2>
          <button type="button" className="btn-2" onClick={() => set("variants", [...v.variants, { name: "", price: null, stock: null }])}>Tambah varian</button>
        </div>
        {!v.variants.length && <p className="text-sm text-zinc-500">Tanpa varian. ID checkout produk: <code className="code">{v.rgc_id || "belum diisi"}</code></p>}
        <div className="space-y-2">
          {v.variants.map((x, i) => (
            <div key={x.id ?? `n${i}`} className="grid grid-cols-2 items-end gap-2 border-t border-zinc-200 py-4 first:border-t-0 md:grid-cols-3">
              <div><label className="lbl">Nama varian</label><input className="inp" required value={x.name} onChange={(e) => setVariant(i, { name: e.target.value })} /></div>
              <div><label className="lbl">Harga (kosong: ikut produk)</label><input type="number" min={0} className="inp" value={x.price ?? ""} onChange={(e) => setVariant(i, { price: num(e.target.value) })} /></div>
              <div><label className="lbl">Stok</label><input type="number" min={0} className="inp" value={x.stock ?? ""} onChange={(e) => setVariant(i, { stock: num(e.target.value) })} /></div>
              <div><label className="lbl">Berat (gram)</label><input type="number" min={0} className="inp" placeholder="ikut produk" value={x.weight ?? ""} onChange={(e) => setVariant(i, { weight: num(e.target.value) })} /></div>
              <div><label className="lbl">ID varian Shopee </label><input className="inp" value={x.shopee_variation_id ?? ""} onChange={(e) => setVariant(i, { shopee_variation_id: e.target.value })} /></div>
              <div><label className="lbl">Kode SKU</label><input className="inp font-mono" value={x.sku ?? ""} onChange={(e) => setVariant(i, { sku: e.target.value })} /></div>
              <div className="flex gap-2 md:col-span-3">
                <button type="button" className="btn-2" disabled={i === 0} onClick={() => set("variants", move(v.variants, i, -1))}>Naikkan</button>
                <button type="button" className="btn-2" disabled={i === v.variants.length - 1} onClick={() => set("variants", move(v.variants, i, 1))}>Turunkan</button>
                <button type="button" className="btn-danger" aria-label={`Hapus varian ${x.name || i + 1}`} onClick={() => set("variants", v.variants.filter((_, j) => j !== i))}>Hapus</button>
              </div>
            </div>
          ))}
        </div>
      </section>

        </div>
        <div className="min-w-0 space-y-5">
        <section className="card space-y-4">
          <h2 className="h2">Tampil di toko</h2>
            <div>
              <label className="lbl" htmlFor="status">Status</label>
              <select id="status" className="inp" value={v.status} onChange={(e) => set("status", e.target.value as "publish" | "draft")}>
                <option value="publish">Tampil</option><option value="draft">Draft</option>
              </select>
            </div>
            <div>
              <label className="lbl" htmlFor="brand">Brand</label>
              <select id="brand" className="inp" value={v.brand ?? "reglow"} onChange={(e) => set("brand", e.target.value as Brand)}>
                {BRAND_IDS.map((b) => <option key={b} value={b}>{BRANDS[b]}</option>)}
              </select>
              <p className="hint">Menentukan toko yang menampilkan produk ini.</p>
            </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={v.favorite} onChange={(e) => set("favorite", e.target.checked)} /> Produk Favorit</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={v.live} onChange={(e) => set("live", e.target.checked)} /> Tampil di keranjang Live</label>
        </section>
        <section className="card space-y-4">
          <h2 className="h2">Harga dan stok</h2>
          {([["price", "Harga jual (Rp)", true], ["price_original", "Harga coret (Rp)", false], ["flash_price", "Harga flash sale (Rp)", false]] as const).map(([k, label, req]) => (
            <div key={k}>
              <label className="lbl" htmlFor={k}>{label}</label>
              <input id={k} type="number" min={0} required={req} className="inp" value={v[k]} onChange={(e) => set(k, Number(e.target.value))} />
            </div>
          ))}
          <div>
            <label className="lbl" htmlFor="flash_end">Flash sale berakhir (WIB)</label>
            <input id="flash_end" type="datetime-local" className="inp" value={v.flash_end ?? ""} onChange={(e) => set("flash_end", e.target.value || null)} />
          </div>
          <div>
            <label className="lbl" htmlFor="stock">Stok</label>
            <input id="stock" type="number" min={0} className="inp" value={v.stock ?? ""} onChange={(e) => set("stock", num(e.target.value))} />
            <p className="hint">Kosong = tidak dibatasi. 0 = habis (disembunyikan dari toko).</p>
          </div>
          <div>
            <label className="lbl" htmlFor="weight">Berat kirim (gram)</label>
            <input id="weight" type="number" min={0} className="inp" value={v.weight ?? ""} onChange={(e) => set("weight", num(e.target.value))} />
          </div>
          <div>
            <label className="lbl" htmlFor="sku">Kode SKU</label>
            <input id="sku" className="inp font-mono" value={v.sku ?? ""} onChange={(e) => set("sku", e.target.value)} />
            <p className="hint">Kode dari master SKU. Paket: pisahkan dengan spasi, mis. RG-SPC-90 RG-SPB-150 RG-RJ-20.</p>
          </div>
        </section>
      <section className="card space-y-4">
        <h2 className="h2">Kategori dan detail</h2>
        <div>
          <span className="lbl">Kategori</span>
          <div className="grid grid-cols-2 gap-x-3 gap-y-2">
            {categories.map((c) => (
              <label key={c.id} className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={v.categories.includes(c.id)} onChange={(e) => set("categories", e.target.checked ? [...v.categories, c.id] : v.categories.filter((x) => x !== c.id))} />
                {c.name}
              </label>
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <div>
            <label className="lbl" htmlFor="badges">Label</label>
            <input id="badges" className="inp" value={v.badges.join(", ")} onChange={(e) => set("badges", e.target.value.split(",").map((s) => s.trim()).filter(Boolean))} />
            <p className="hint">Pisahkan dengan koma. Label &quot;Mall&quot; untuk semua produk diatur di Pengaturan Toko.</p>
          </div>
          <div><label className="lbl" htmlFor="bpom">No. BPOM</label><input id="bpom" className="inp" value={v.bpom ?? ""} onChange={(e) => set("bpom", e.target.value)} /></div>
          <div className="grid grid-cols-2 gap-2">
            <div><label className="lbl" htmlFor="rating">Rating</label><input id="rating" type="number" step="0.1" min={0} max={5} className="inp" value={v.rating} onChange={(e) => set("rating", Number(e.target.value))} /></div>
            <div><label className="lbl" htmlFor="sold">Terjual</label><input id="sold" type="number" min={0} className="inp" value={v.sold} onChange={(e) => set("sold", Number(e.target.value))} /></div>
          </div>
        </div>
        <div className="space-y-3">
          <div><label className="lbl" htmlFor="live_order">Urutan di Live</label><input id="live_order" type="number" className="inp" value={v.live_order} onChange={(e) => set("live_order", Number(e.target.value))} /></div>
          <div><label className="lbl" htmlFor="sort_order">Urutan di toko</label><input id="sort_order" type="number" className="inp" value={v.sort_order} onChange={(e) => set("sort_order", Number(e.target.value))} /></div>
          <div><label className="lbl" htmlFor="rgc_id">ID checkout (produk tanpa varian)</label><input id="rgc_id" className="inp" value={v.rgc_id ?? ""} onChange={(e) => set("rgc_id", e.target.value.toLowerCase())} aria-describedby="rgc_id_hint" /><p id="rgc_id_hint" className="mt-1 text-xs text-zinc-500">Huruf kecil, angka, tanda - atau _. Tidak boleh sama dengan produk lain.</p></div>
        </div>
      </section>

        </div>
      </div>

      <div className="savebar">
        <button className="btn" disabled={pending}>{pending ? "Menyimpan…" : "Simpan produk"}</button>
        {v.id && (
          <button type="button" className="btn-danger" disabled={pending} onClick={() => {
            if (confirm(`Hapus "${v.name}"? Tindakan ini tidak bisa dibatalkan.`)) exec(() => deleteProductsAction([v.id!]), () => router.replace("/admin/produk"));
          }}>Hapus produk</button>
        )}
        <div className="flex-1"><Notice msg={msg} /></div>
      </div>
    </form>
  );
}
