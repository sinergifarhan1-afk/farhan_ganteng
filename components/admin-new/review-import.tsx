"use client";
import { useState } from "react";
import Papa from "papaparse";
import { useRouter } from "next/navigation";
import { importTiktokReviewsAction } from "@/app/admin/actions";
import { Notice } from "./ui";

const CHUNK = 2000;

/** Impor CSV ulasan TikTok Shop: dibaca di browser, dikirim per 2000 baris (batas unggah server). */
export function ReviewImport() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const file = (new FormData(e.currentTarget).get("file") as File | null);
    if (!file || !file.size) { setMsg({ ok: false, text: "Pilih file CSV dulu." }); return; }
    setBusy(true); setMsg(null);
    const parsed = Papa.parse<Record<string, string>>((await file.text()).replace(/^﻿/, ""), {
      header: true, skipEmptyLines: true, transformHeader: (h) => h.trim().toLowerCase(),
    });
    if (!parsed.meta.fields?.includes("sku_id") || !parsed.meta.fields?.includes("order_id")) {
      setBusy(false); setMsg({ ok: false, text: "Kolom sku_id / order_id tidak ditemukan. Pakai file ekspor ulasan TikTok Shop." }); return;
    }
    const total = { added: 0, duplicate: 0, invalid: 0, unmapped: {} as Record<string, number> };
    for (let i = 0; i < parsed.data.length; i += CHUNK) {
      setProgress(`Memproses ${Math.min(i + CHUNK, parsed.data.length).toLocaleString("id-ID")} / ${parsed.data.length.toLocaleString("id-ID")} baris…`);
      const r = await importTiktokReviewsAction(parsed.data.slice(i, i + CHUNK));
      if (!r.ok || !r.data) { setBusy(false); setProgress(""); setMsg({ ok: false, text: r.ok ? "Impor gagal." : r.error }); return; }
      total.added += r.data.added; total.duplicate += r.data.duplicate; total.invalid += r.data.invalid;
      for (const [k, v] of Object.entries(r.data.unmapped)) total.unmapped[k] = (total.unmapped[k] ?? 0) + v;
    }
    const un = Object.entries(total.unmapped);
    const unN = un.reduce((n, [, v]) => n + v, 0);
    setBusy(false); setProgress("");
    setMsg({
      ok: true,
      text: `${total.added.toLocaleString("id-ID")} ulasan ditambahkan, ${total.duplicate.toLocaleString("id-ID")} sudah ada.` +
        (total.invalid ? ` ${total.invalid} baris tidak valid.` : "") +
        (unN ? ` ${unN} ulasan dilewati karena SKU TikTok belum dipetakan ke produk: ${un.map(([k, v]) => `${k} (${v})`).join(", ")}.` : ""),
    });
    router.refresh();
  }

  return (
    <section className="card space-y-4">
      <h2 className="h2">Impor ulasan TikTok Shop</h2>
      <p className="max-w-[80ch] text-[13px] text-zinc-500">File CSV ekspor ulasan TikTok Shop (kolom rating, review_text, review_date, order_id, product_id, sku_id). Ulasan dicocokkan ke produk lewat SKU TikTok; ulasan yang sudah ada tidak digandakan.</p>
      <form className="flex flex-wrap items-end gap-2" onSubmit={onSubmit}>
        <div className="flex-1"><label className="lbl" htmlFor="tts-csv">File .csv</label><input id="tts-csv" name="file" type="file" accept=".csv,text/csv" className="inp" disabled={busy} /></div>
        <button className="btn" disabled={busy}>{busy ? "Mengimpor…" : "Impor ulasan"}</button>
      </form>
      {progress && <p className="text-sm text-zinc-600" aria-live="polite">{progress}</p>}
      <Notice msg={msg} />
    </section>
  );
}
