"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteCategoryAction, saveCategoryAction } from "@/app/admin/actions";
import { ImageUpload, Notice, slugify, Thumb, useAction } from "./ui";

type Row = { id?: number; name: string; slug: string; position: number; image: string | null; banner?: string | null; home?: boolean; products?: number };

export function CategoryEditor({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const { pending, msg, exec } = useAction();
  const [edit, setEdit] = useState<Row | null>(null);
  const done = () => { setEdit(null); router.refresh(); };
  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-zinc-50 text-left text-zinc-600"><tr><th className="p-3">Urutan</th><th className="p-3">Nama</th><th className="p-3">Slug</th><th className="p-3">Produk</th><th className="p-3">Beranda</th><th className="p-3" /></tr></thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id} className="border-t border-zinc-100">
                <td className="p-3">{c.position}</td><td className="p-3 font-medium">{c.name}</td><td className="p-3 text-zinc-500">{c.slug}</td><td className="p-3">{c.products}</td><td className="p-3">{c.home ? (c.banner ? "Ya" : "Ya, tanpa banner") : "-"}</td>
                <td className="p-3 text-right"><button className="text-brand" onClick={() => setEdit(c)}>Ubah</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <form className="card h-fit space-y-3" onSubmit={(e) => { e.preventDefault(); if (edit) exec(() => saveCategoryAction(edit), done); }}>
        <div className="flex items-center justify-between">
          <h2 className="h2 mb-0">{edit?.id ? "Ubah kategori" : "Kategori baru"}</h2>
          {!edit && <button type="button" className="btn-2" onClick={() => setEdit({ name: "", slug: "", position: rows.length, image: null })}>Tambah</button>}
        </div>
        {edit && (
          <>
            <div><label className="lbl" htmlFor="c-name">Nama</label><input id="c-name" className="inp" required value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value, slug: edit.id ? edit.slug : slugify(e.target.value) })} /></div>
            <div><label className="lbl" htmlFor="c-slug">Slug</label><input id="c-slug" className="inp" required pattern="[a-z0-9-]+" value={edit.slug} onChange={(e) => setEdit({ ...edit, slug: e.target.value })} /></div>
            <div><label className="lbl" htmlFor="c-pos">Urutan</label><input id="c-pos" type="number" className="inp" value={edit.position} onChange={(e) => setEdit({ ...edit, position: Number(e.target.value) })} /></div>
            <div className="flex items-end gap-3">
              {edit.image && <Thumb path={edit.image} onRemove={() => setEdit({ ...edit, image: null })} />}
              <ImageUpload folder="categories" label="Gambar" onUploaded={(p) => setEdit({ ...edit, image: p })} />
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!edit.home} onChange={(e) => setEdit({ ...edit, home: e.target.checked })} /> Tampil di beranda (banner + etalase produk)</label>
            <div className="flex items-end gap-3">
              {edit.banner && <Thumb path={edit.banner} onRemove={() => setEdit({ ...edit, banner: null })} />}
              <ImageUpload folder="categories" label="Banner beranda (3:1, mis. 1200×400)" onUploaded={(p) => setEdit({ ...edit, banner: p })} />
            </div>
            <div className="flex gap-2">
              <button className="btn" disabled={pending}>Simpan</button>
              <button type="button" className="btn-2" onClick={() => setEdit(null)}>Batal</button>
              {edit.id && <button type="button" className="btn-danger ml-auto" onClick={() => confirm(`Hapus kategori "${edit.name}"?`) && exec(() => deleteCategoryAction(edit.id!), done)}>Hapus</button>}
            </div>
          </>
        )}
        <Notice msg={msg} />
      </form>
    </div>
  );
}
