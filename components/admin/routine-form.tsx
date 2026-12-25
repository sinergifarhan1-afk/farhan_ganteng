"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteRoutineAction, saveRoutineAction } from "@/app/admin/actions";
import { config } from "@/lib/config";
import { ImageUpload, Notice, slugify, Thumb, useAction } from "./ui";

type Step = { product_id: number; time: string; step: string; core: boolean };

export function RoutineForm({ initial, products }: { initial: Record<string, unknown>; products: { id: number; name: string }[] }) {
  const [v, setV] = useState(initial);
  const router = useRouter();
  const { pending, msg, exec } = useAction();
  const set = (k: string, val: unknown) => setV((s) => ({ ...s, [k]: val }));
  const steps = (v.steps as Step[]) ?? [];
  const toggle = (k: "concerns" | "types", key: string) => {
    const cur = (v[k] as string[]) ?? [];
    set(k, cur.includes(key) ? cur.filter((x) => x !== key) : [...cur, key]);
  };
  return (
    <form className="flex flex-col gap-5" onSubmit={(e) => { e.preventDefault(); exec(() => saveRoutineAction(v as never), () => router.replace("/admin/rutinitas")); }}>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <section className="card">
        <div className="mb-3 flex items-center justify-between"><h2 className="h2 mb-0">Langkah</h2>
          <button type="button" className="btn-2" onClick={() => set("steps", [...steps, { product_id: products[0]?.id, time: "pagi", step: "", core: false }])}>Tambah langkah</button></div>
        {!steps.length && <p className="text-[13px] text-zinc-500">Belum ada langkah. Tekan Tambah langkah untuk mulai menyusun.</p>}
        <div>
          {steps.map((s, i) => (
            <div key={i} className="grid items-end gap-2 border-t border-zinc-200 py-4 first:border-t-0 sm:grid-cols-2 xl:grid-cols-[150px_1fr_auto_auto]">
              <div className="sm:col-span-2 xl:col-span-4"><label className="lbl">Produk</label><select className="inp" value={s.product_id} onChange={(e) => set("steps", steps.map((x, j) => (j === i ? { ...x, product_id: Number(e.target.value) } : x)))}>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
              <div><label className="lbl">Waktu</label><select className="inp" value={s.time} onChange={(e) => set("steps", steps.map((x, j) => (j === i ? { ...x, time: e.target.value } : x)))}>{Object.entries(config.times).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
              <div><label className="lbl">Nama langkah</label><input className="inp" required value={s.step} onChange={(e) => set("steps", steps.map((x, j) => (j === i ? { ...x, step: e.target.value } : x)))} /></div>
              <label className="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" checked={s.core} onChange={(e) => set("steps", steps.map((x, j) => (j === i ? { ...x, core: e.target.checked } : x)))} />Langkah inti</label>
              <button type="button" className="btn-danger justify-self-start" aria-label={`Hapus langkah ${i + 1}`} onClick={() => set("steps", steps.filter((_, j) => j !== i))}>Hapus</button>
            </div>
          ))}
        </div>
      </section>
      <div className="space-y-5">
      <section className="card grid gap-4 sm:grid-cols-2"><h2 className="h2 mb-0 sm:col-span-2">Info</h2>
        <div><label className="lbl" htmlFor="ro-n">Nama rutinitas</label><input id="ro-n" className="inp" required value={String(v.name)} onChange={(e) => setV((s) => ({ ...s, name: e.target.value, slug: s.id ? s.slug : slugify(e.target.value) }))} /></div>
        <div><label className="lbl" htmlFor="ro-s">Slug</label><input id="ro-s" className="inp" required pattern="[a-z0-9-]+" value={String(v.slug)} onChange={(e) => set("slug", e.target.value)} /></div>
        <div className="sm:col-span-2"><label className="lbl" htmlFor="ro-d">Deskripsi singkat</label><textarea id="ro-d" className="inp" rows={2} value={String(v.desc ?? "")} onChange={(e) => set("desc", e.target.value)} /></div>
        <div><label className="lbl" htmlFor="ro-p">Urutan</label><input id="ro-p" type="number" className="inp" value={Number(v.position)} onChange={(e) => set("position", Number(e.target.value))} /></div>
        <div className="flex items-end gap-3">{Boolean(v.image) && <Thumb path={String(v.image)} onRemove={() => set("image", null)} />}<ImageUpload folder="routines" label="Gambar" onUploaded={(p) => set("image", p)} /></div>
      </section>
      <section className="card space-y-4"><h2 className="h2 mb-0">Muncul di kuis untuk</h2>
        <fieldset><legend className="lbl">Masalah kulit</legend>
          {Object.entries(config.concerns).map(([k, label]) => <label key={k} className="flex items-center gap-2 py-1 text-sm"><input type="checkbox" checked={((v.concerns as string[]) ?? []).includes(k)} onChange={() => toggle("concerns", k)} />{label}</label>)}
        </fieldset>
        <fieldset><legend className="lbl">Jenis kulit</legend>
          {Object.entries(config.skin_types).map(([k, label]) => <label key={k} className="flex items-center gap-2 py-1 text-sm"><input type="checkbox" checked={((v.types as string[]) ?? []).includes(k)} onChange={() => toggle("types", k)} />{label}</label>)}
        </fieldset>
      </section>
      </div>
      </div>
      <div className="savebar">
        <button className="btn" disabled={pending}>Simpan rutinitas</button>
        {Boolean(v.id) && <button type="button" className="btn-danger" onClick={() => confirm("Hapus rutinitas ini?") && exec(() => deleteRoutineAction(Number(v.id)), () => router.replace("/admin/rutinitas"))}>Hapus rutinitas</button>}
        <div className="flex-1"><Notice msg={msg} /></div>
      </div>
    </form>
  );
}
