"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteReviewAction, saveReviewAction } from "@/app/admin/actions";
import { fromJakartaInput } from "@/lib/time";
import { ImageUpload, Notice, Thumb, useAction } from "./ui";

export function ReviewForm({ initial, products }: { initial: Record<string, unknown>; products: { id: number; name: string }[] }) {
  const [v, setV] = useState(initial);
  const router = useRouter();
  const { pending, msg, exec } = useAction();
  const set = (k: string, val: unknown) => setV((s) => ({ ...s, [k]: val }));
  const photos = (v.photos as string[]) ?? [];
  return (
    <form className="flex flex-col gap-5" onSubmit={(e) => { e.preventDefault(); exec(() => saveReviewAction({ ...(v as Record<string, unknown>), reviewed_at: fromJakartaInput(v.reviewed_at as string) } as never), () => router.replace("/admin/ulasan")); }}>
      <section className="card max-w-3xl space-y-4">
      <div><label className="lbl" htmlFor="r-p">Produk</label>
        <select id="r-p" className="inp" value={String(v.product_id)} onChange={(e) => set("product_id", Number(e.target.value))}>
          {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="lbl" htmlFor="r-n">Nama pembeli</label><input id="r-n" className="inp" required placeholder="mis. R***a" value={String(v.name ?? "")} onChange={(e) => set("name", e.target.value)} /></div>
        <div><label className="lbl" htmlFor="r-r">Rating</label>
          <select id="r-r" className="inp" value={String(v.rating)} onChange={(e) => set("rating", Number(e.target.value))}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} dari 5</option>)}</select></div>
        <div><label className="lbl" htmlFor="r-s">Sumber</label><input id="r-s" className="inp" placeholder="mis. Shopee" value={String(v.source ?? "")} onChange={(e) => set("source", e.target.value)} /></div>
        <div><label className="lbl" htmlFor="r-v">Varian dibeli</label><input id="r-v" className="inp" value={String(v.variant ?? "")} onChange={(e) => set("variant", e.target.value)} /></div>
        <div><label className="lbl" htmlFor="r-k">Jenis kulit</label><input id="r-k" className="inp" value={String(v.skin ?? "")} onChange={(e) => set("skin", e.target.value)} /></div>
        <div><label className="lbl" htmlFor="r-d">Tanggal ulasan (WIB)</label><input id="r-d" type="datetime-local" className="inp" value={String(v.reviewed_at ?? "")} onChange={(e) => set("reviewed_at", e.target.value || null)} /></div>
      </div>
      <div><label className="lbl" htmlFor="r-t">Ulasan</label><textarea id="r-t" className="inp" rows={4} value={String(v.text ?? "")} onChange={(e) => set("text", e.target.value)} /></div>
      <div className="flex flex-wrap items-end gap-3">
        {photos.map((p) => <Thumb key={p} path={p} onRemove={() => set("photos", photos.filter((x) => x !== p))} />)}
        <ImageUpload folder="reviews" multiple label="Tambah foto" onUploaded={(p) => setV((s) => ({ ...s, photos: [...((s.photos as string[]) ?? []), p] }))} />
      </div>
      </section>
      <div className="savebar">
        <button className="btn" disabled={pending}>Simpan ulasan</button>
        {Boolean(v.id) && <button type="button" className="btn-danger" onClick={() => confirm("Hapus ulasan ini?") && exec(() => deleteReviewAction(Number(v.id)), () => router.replace("/admin/ulasan"))}>Hapus ulasan</button>}
        <div className="flex-1"><Notice msg={msg} /></div>
      </div>
    </form>
  );
}
