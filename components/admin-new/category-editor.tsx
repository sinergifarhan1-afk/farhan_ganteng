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
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="tblbox h-fit">
        <table className="tbl stack">
          <thead><tr><th>Urutan</th><th>Nama</th><th className="text-right">Produk</th><th>Beranda</th><th><span className="sr-only">Aksi</span></th></tr></thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id} className={edit?.id === c.id ? "bg-accent-soft" : undefined}>
                <td data-l="Urutan" className="tabular-nums">{c.position}</td>
                <td data-l="Nama"><div><div className="font-semibold">{c.name}</div><div className="code text-zinc-500">{c.slug}</div></div></td>
                <td data-l="Produk" className="text-right tabular-nums">{c.products}</td>
                <td data-l="Beranda"><span className={`badge ${c.home ? (c.banner ? "b-ok" : "b-warn") : "b-mute"}`}>{c.home ? (c.banner ? "Tampil" : "Tampil, tanpa banner") : "Tidak tampil"}</span></td>
                <td className="text-right"><button type="button" className="btn-2 btn-sm" aria-label={`Ubah ${c.name}`} onClick={() => setEdit(c)}>Ubah</button></td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={5} className="empty">Belum ada kategori. Tekan Tambah kategori untuk membuat yang pertama.</td></tr>}
          </tbody>
        </table>
      </div>
      <form className="card h-fit space-y-4" onSubmit={(e) => { e.preventDefault(); if (edit) exec(() => saveCategoryAction(edit), done); }}>
        <div className="flex items-center justify-between">
          <h2 className="h2 mb-0">{edit?.id ? `Ubah ${edit.name}` : "Kategori baru"}</h2>
          {!edit && <button type="button" className="btn-2" onClick={() => setEdit({ name: "", slug: "", position: rows.length, image: null })}>Tambah kategori</button>}
        </div>
        {!edit && <p className="text-[13px] text-zinc-500">Pilih Ubah di salah satu baris untuk mengganti nama, gambar, atau posisinya di beranda.</p>}
        {edit && (
          <>
            <div><label className="lbl" htmlFor="c-name">Nama</label><input id="c-name" className="inp" required value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value, slug: edit.id ? edit.slug : slugify(e.target.value) })} /></div>
            <div><label className="lbl" htmlFor="c-slug">Slug</label><input id="c-slug" className="inp" required pattern="[a-z0-9-]+" value={edit.slug} onChange={(e) => setEdit({ ...edit, slug: e.target.value })} /></div>
            <div><label className="lbl" htmlFor="c-pos">Urutan</label><input id="c-pos" type="number" className="inp" value={edit.position} onChange={(e) => setEdit({ ...edit, position: Number(e.target.value) })} /></div>
            <div className="flex items-end gap-3">
              {edit.image && <Thumb path={edit.image} onRemove={() => setEdit({ ...edit, image: null })} />}
              <ImageUpload folder="categories" label="Gambar" onUploaded={(p) => setEdit({ ...edit, image: p })} />
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!edit.home} onChange={(e) => setEdit({ ...edit, home: e.target.checked })} /> Tampil di beranda (banner dan etalase produk)</label>
            <div className="flex items-end gap-3">
              {edit.banner && <Thumb path={edit.banner} onRemove={() => setEdit({ ...edit, banner: null })} />}
              <ImageUpload folder="categories" label="Banner beranda (3:1, mis. 1200 x 400)" onUploaded={(p) => setEdit({ ...edit, banner: p })} />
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
