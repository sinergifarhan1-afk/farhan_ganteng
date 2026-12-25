"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { deletePixelAction, savePixelAction } from "@/app/admin/actions";
import { Notice, useAction } from "./ui";

type AdminPixel = { key: string; pixel_id: string; test_code: string; token_hint: string; ad_account_id?: string };
const EMPTY = { key: "", pixel_id: "", token: "", test_code: "", ad_account_id: "" };

/** Daftar Meta Pixel. Ada di dalam form pengaturan, jadi semua tombol type="button" dan Enter tidak mengirim form luar. */
export function PixelsPanel({ pixels }: { pixels: AdminPixel[] }) {
  const router = useRouter();
  const { pending, msg, exec } = useAction();
  const [f, setF] = useState(EMPTY);
  const [editing, setEditing] = useState(false);
  const save = () => exec(() => savePixelAction(f), () => { setF(EMPTY); setEditing(false); router.refresh(); });
  const field = (k: keyof typeof EMPTY, label: string, hint = "", type = "text") => (
    <div>
      <label className="lbl" htmlFor={`px-${k}`}>{label}</label>
      <input id={`px-${k}`} type={type} className="inp" value={f[k]} autoComplete={type === "password" ? "new-password" : "off"}
        readOnly={k === "key" && editing} onChange={(e) => setF((x) => ({ ...x, [k]: e.target.value }))}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); save(); } }} />
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
  return (
    <section className="card space-y-4">
      <h2 className="h2 mb-0">Meta Pixel</h2>
      <p className="max-w-[90ch] text-[13px] leading-relaxed text-zinc-500">Pixel dipasang di halaman toko, checkout, dan terima kasih. Semua event perilaku (lihat produk, kategori, cari, keranjang, checkout, pembelian, dll.) juga dikirim dari server (Conversions API) ke setiap Pixel yang punya token, dengan ID event yang sama, jadi Meta menghitungnya sekali. Bila ID akun iklan diisi, Purchase hanya dikirim ke Pixel akun iklan yang iklannya diklik pembeli (dikenali dari ID iklan di link, atau parameter <code>rg_px=kunci</code>); order organik atau dari akun yang tidak dikenal tetap ke semua Pixel.</p>
      <div className="overflow-x-auto">
      <table className="tbl stack">
        <thead><tr><th>Kunci</th><th>ID Pixel</th><th>Token CAPI</th><th>Akun iklan</th><th>Kode uji</th><th><span className="sr-only">Aksi</span></th></tr></thead>
        <tbody>
          {pixels.map((p) => (
            <tr key={p.key}>
              <td data-l="Kunci" className="font-semibold">{p.key}</td><td data-l="ID Pixel" className="code">{p.pixel_id}</td>
              <td data-l="Token CAPI">{p.token_hint ? `Tersimpan (${p.token_hint})` : <span className="badge b-warn">Belum diisi</span>}</td>
              <td data-l="Akun iklan">{p.ad_account_id || "-"}</td>
              <td data-l="Kode uji">{p.test_code ? <span className="badge b-warn">{p.test_code} (event uji)</span> : "-"}</td>
              <td className="whitespace-nowrap text-right">
                <button type="button" className="btn-2 btn-sm mr-2" aria-label={`Ubah Pixel ${p.key}`} onClick={() => { setF({ key: p.key, pixel_id: p.pixel_id, token: "", test_code: p.test_code, ad_account_id: p.ad_account_id ?? "" }); setEditing(true); }}>Ubah</button>
                <button type="button" className="btn-danger btn-sm" aria-label={`Hapus Pixel ${p.key}`} disabled={pending}
                  onClick={() => { if (confirm(`Hapus Pixel ${p.key}?`)) exec(() => deletePixelAction(p.key), () => router.refresh()); }}>Hapus</button>
              </td>
            </tr>
          ))}
          {!pixels.length && <tr><td colSpan={6} className="empty">Belum ada Pixel. Isi formulir di bawah untuk menambahkan.</td></tr>}
        </tbody>
      </table>
      </div>
      <div className="grid gap-x-5 gap-y-4 border-t border-zinc-200 pt-4 sm:grid-cols-2">
        <p className="text-[13px] font-bold sm:col-span-2">{editing ? `Ubah Pixel ${f.key}` : "Tambah Pixel"}</p>
        {field("key", "Kunci", "Nama pendek, mis. bca")}
        {field("pixel_id", "ID Pixel", "Angka dari Meta Events Manager")}
        {field("token", "Token Conversions API", editing ? "Kosongkan bila tidak diubah" : "Di Events Manager: Pengaturan, lalu Conversions API", "password")}
        {field("ad_account_id", "ID akun iklan (opsional)", "Angka act_… dari Ads Manager. Bila diisi, Purchase hanya dikirim ke Pixel akun iklan yang diklik pembeli")}
        {field("test_code", "Kode uji (opsional)", "Isi hanya saat mengetes di Test Events, lalu kosongkan lagi")}
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <button type="button" className="btn-2" disabled={pending} onClick={save}>{pending ? "Menyimpan…" : "Simpan Pixel"}</button>
          {editing && <button type="button" className="btn-2" onClick={() => { setF(EMPTY); setEditing(false); }}>Batal</button>}
          <div className="flex-1"><Notice msg={msg} /></div>
        </div>
      </div>
    </section>
  );
}
