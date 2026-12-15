"use client";
import { useRef, useState } from "react";
import { downloadImagesAction, importStatsAction, previewImportAction, runImportAction } from "@/app/admin/actions";
import { Notice, useAction } from "./ui";

export function ImportPanel() {
  const form = useRef<HTMLFormElement>(null);
  const cat = useAction();
  const stats = useAction();
  const [preview, setPreview] = useState("");
  const [img, setImg] = useState<{ running: boolean; done: number; failed: number; remaining: number } | null>(null);

  async function downloadAll() {
    let done = 0, failed = 0;
    setImg({ running: true, done, failed, remaining: 0 });
    for (;;) {
      const r = await downloadImagesAction();
      if (!r.ok || !r.data) { setImg((s) => s && { ...s, running: false }); cat.setMsg({ ok: false, text: r.ok ? "Gagal mengunduh foto." : r.error }); return; }
      done += r.data.done; failed += r.data.failed;
      setImg({ running: r.data.remaining > 0 && r.data.done + r.data.failed > 0, done, failed, remaining: r.data.remaining });
      if (r.data.remaining === 0 || r.data.done + r.data.failed === 0) break;
    }
  }

  return (
    <div className="max-w-3xl space-y-5">
      <section className="card space-y-3">
        <h2 className="h2">Katalog produk</h2>
        <p className="text-sm text-zinc-600">
          Unggah 3 file dari Shopee Seller Centre → Produk Saya → Mass Update: Informasi Dasar, Informasi Penjualan, dan Informasi Media.
          Produk dicocokkan lewat ID produk Shopee; rating, terjual, label manual, dan Live tidak diubah. Produk yang tidak ada di file dijadikan draft.
        </p>
        <form ref={form} className="space-y-3" onSubmit={(e) => e.preventDefault()}>
          <label className="lbl" htmlFor="files">File .xlsx (3 file)</label>
          <input id="files" name="files" type="file" multiple accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="inp" onChange={() => setPreview("")} />
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-2" disabled={cat.pending} onClick={() => cat.exec(() => previewImportAction(new FormData(form.current!)), (d) => setPreview(String(d ?? "")))}>Pratinjau</button>
            <button type="button" className="btn" disabled={cat.pending || !preview} onClick={() => {
              if (confirm(`Impor katalog dari Shopee?\n\n${preview}\nData produk akan diperbarui; produk yang tidak ada di file dijadikan draft.`)) cat.exec(() => runImportAction(new FormData(form.current!)), () => downloadAll());
            }}>{cat.pending ? "Memproses…" : "Impor"}</button>
          </div>
        </form>
        <Notice msg={cat.msg} />
        {img && (
          <div role="status" className="space-y-1 text-sm">
            <div>Foto: {img.done} terunduh{img.failed ? `, ${img.failed} gagal` : ""}{img.running ? `, ${img.remaining} tersisa…` : img.remaining ? `, ${img.remaining} tersisa` : " — selesai"}</div>
            <div className="h-2 overflow-hidden rounded bg-zinc-200"><div className="h-full bg-brand transition-all" style={{ width: `${img.done + img.failed + img.remaining ? Math.round(((img.done + img.failed) / (img.done + img.failed + img.remaining)) * 100) : 100}%` }} /></div>
          </div>
        )}
        <button type="button" className="btn-2" disabled={img?.running} onClick={downloadAll}>Lanjutkan unduh foto</button>
      </section>
      <section className="card space-y-3">
        <h2 className="h2">Rating & terjual</h2>
        <p className="text-sm text-zinc-600">CSV dengan kolom kode_produk, rating, terjual (boleh 10RB+). Hanya rating dan terjual yang diubah.</p>
        <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); stats.exec(() => importStatsAction(fd)); }}>
          <div className="flex-1"><label className="lbl" htmlFor="csv">File .csv</label><input id="csv" name="file" type="file" accept=".csv,text/csv" className="inp" /></div>
          <button className="btn" disabled={stats.pending}>Impor rating & terjual</button>
        </form>
        <Notice msg={stats.msg} />
      </section>
    </div>
  );
}
