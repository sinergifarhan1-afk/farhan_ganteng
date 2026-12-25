"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteTiktokPixelAction, saveTiktokPixelAction } from "@/app/admin/actions";
import { Notice, useAction } from "./ui";

export type AdminTiktokPixel = { key: string; pixel_code: string; test_code: string; token_hint: string };
const EMPTY = { key: "", pixel_code: "", token: "", test_code: "" };

/** Daftar Pixel TikTok. Ada di dalam form pengaturan, jadi semua tombol type="button". */
export function TiktokPixelsPanel({ pixels }: { pixels: AdminTiktokPixel[] }) {
  const router = useRouter();
  const { pending, msg, exec } = useAction();
  const [f, setF] = useState(EMPTY);
  const [editing, setEditing] = useState(false);
  const save = () => exec(() => saveTiktokPixelAction(f), () => { setF(EMPTY); setEditing(false); router.refresh(); });
  const field = (k: keyof typeof EMPTY, label: string, hint = "", type = "text") => (
    <div>
      <label className="lbl" htmlFor={`tt-${k}`}>{label}</label>
      <input id={`tt-${k}`} type={type} className="inp" value={f[k]} autoComplete={type === "password" ? "new-password" : "off"}
        readOnly={k === "key" && editing} onChange={(e) => setF((x) => ({ ...x, [k]: e.target.value }))}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); save(); } }} />
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
  return (
    <section className="card space-y-4">
      <h2 className="h2 mb-0">TikTok Pixel</h2>
      <p className="max-w-[90ch] text-[13px] leading-relaxed text-zinc-500">Dipasang di toko, checkout, dan terima kasih. Lihat produk, cari, tambah ke keranjang, pilih pembayaran, chat, checkout, dan pembelian juga dikirim dari server (Events API) dengan ID event yang sama, jadi TikTok menghitungnya sekali.</p>
      <div className="overflow-x-auto">
      <table className="tbl stack">
        <thead><tr><th>Kunci</th><th>Kode Pixel</th><th>Token Events API</th><th>Kode uji</th><th><span className="sr-only">Aksi</span></th></tr></thead>
        <tbody>
          {pixels.map((p) => (
            <tr key={p.key}>
              <td data-l="Kunci" className="font-semibold">{p.key}</td><td data-l="Kode Pixel" className="code">{p.pixel_code}</td>
              <td data-l="Token Events API">{p.token_hint ? `Tersimpan (${p.token_hint})` : <span className="badge b-warn">Belum diisi</span>}</td>
              <td data-l="Kode uji">{p.test_code ? <span className="badge b-warn">{p.test_code} (event uji)</span> : "-"}</td>
              <td className="whitespace-nowrap text-right">
                <button type="button" className="btn-2 btn-sm mr-2" aria-label={`Ubah Pixel TikTok ${p.key}`} onClick={() => { setF({ key: p.key, pixel_code: p.pixel_code, token: "", test_code: p.test_code }); setEditing(true); }}>Ubah</button>
                <button type="button" className="btn-danger btn-sm" aria-label={`Hapus Pixel TikTok ${p.key}`} disabled={pending}
                  onClick={() => { if (confirm(`Hapus Pixel TikTok ${p.key}?`)) exec(() => deleteTiktokPixelAction(p.key), () => router.refresh()); }}>Hapus</button>
              </td>
            </tr>
          ))}
          {!pixels.length && <tr><td colSpan={5} className="empty">Belum ada Pixel TikTok. Isi formulir di bawah untuk menambahkan.</td></tr>}
        </tbody>
      </table>
      </div>
      <div className="grid gap-x-5 gap-y-4 border-t border-zinc-200 pt-4 sm:grid-cols-2">
        <p className="text-[13px] font-bold sm:col-span-2">{editing ? `Ubah Pixel TikTok ${f.key}` : "Tambah Pixel TikTok"}</p>
        {field("key", "Kunci", "Nama pendek, mis. utama")}
        {field("pixel_code", "Kode Pixel", "Dari TikTok Events Manager, mis. C1ABCD2EFGH3")}
        {field("token", "Token Events API", editing ? "Kosongkan bila tidak diubah" : "Di Events Manager: Pixel, Settings, Events API, lalu Generate Access Token", "password")}
        {field("test_code", "Kode uji (opsional)", "Isi hanya saat mengetes di Test Events, lalu kosongkan lagi")}
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <button type="button" className="btn-2" disabled={pending} onClick={save}>{pending ? "Menyimpan…" : "Simpan Pixel TikTok"}</button>
          {editing && <button type="button" className="btn-2" onClick={() => { setF(EMPTY); setEditing(false); }}>Batal</button>}
          <div className="flex-1"><Notice msg={msg} /></div>
        </div>
      </div>
    </section>
  );
}
