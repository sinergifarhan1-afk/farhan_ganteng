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
      <label className="lbl text-xs" htmlFor={`px-${k}`}>{label}</label>
      <input id={`px-${k}`} type={type} className="inp" value={f[k]} autoComplete={type === "password" ? "new-password" : "off"}
        readOnly={k === "key" && editing} onChange={(e) => setF((x) => ({ ...x, [k]: e.target.value }))}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); save(); } }} />
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
  return (
    <div className="space-y-4 sm:col-span-2">
      <p className="text-sm text-zinc-600">Pixel dipasang di halaman toko, checkout, dan terima kasih. Semua event perilaku (lihat produk, kategori, cari, keranjang, checkout, pembelian, dll.) juga dikirim dari server (Conversions API) ke setiap Pixel yang punya token, dengan ID event yang sama, jadi Meta menghitungnya sekali. Bila ID akun iklan diisi, Purchase hanya dikirim ke Pixel akun iklan yang iklannya diklik pembeli (dikenali dari ID iklan di link, atau parameter <code>rg_px=kunci</code>); order organik atau dari akun yang tidak dikenal tetap ke semua Pixel.</p>
      <table className="w-full text-sm">
        <thead className="text-left text-zinc-600"><tr><th className="py-2">Kunci</th><th>ID Pixel</th><th>Token CAPI</th><th>Akun iklan</th><th>Kode uji</th><th /></tr></thead>
        <tbody>
          {pixels.map((p) => (
            <tr key={p.key} className="border-t border-zinc-100">
              <td className="py-2">{p.key}</td><td>{p.pixel_id}</td>
              <td>{p.token_hint ? `••••${p.token_hint}` : <span className="text-amber-700">Belum diisi</span>}</td>
              <td>{p.ad_account_id || "-"}</td>
              <td>{p.test_code ? <span className="text-amber-700">{p.test_code} (event uji)</span> : "-"}</td>
              <td className="whitespace-nowrap text-right">
                <button type="button" className="mr-3 text-xs underline" onClick={() => { setF({ key: p.key, pixel_id: p.pixel_id, token: "", test_code: p.test_code, ad_account_id: p.ad_account_id ?? "" }); setEditing(true); }}>Ubah</button>
                <button type="button" className="text-xs text-red-700 underline" disabled={pending}
                  onClick={() => { if (confirm(`Hapus Pixel ${p.key}?`)) exec(() => deletePixelAction(p.key), () => router.refresh()); }}>Hapus</button>
              </td>
            </tr>
          ))}
          {!pixels.length && <tr><td colSpan={6} className="py-3 text-zinc-500">Belum ada Pixel.</td></tr>}
        </tbody>
      </table>
      <div className="grid gap-3 rounded-lg bg-zinc-50 p-3 sm:grid-cols-2">
        <p className="text-sm font-medium sm:col-span-2">{editing ? `Ubah Pixel ${f.key}` : "Tambah Pixel"}</p>
        {field("key", "Kunci", "Nama pendek, mis. bca")}
        {field("pixel_id", "ID Pixel", "Angka dari Meta Events Manager")}
        {field("token", "Token Conversions API", editing ? "Kosongkan bila tidak diubah" : "Dari Events Manager → Pengaturan → Conversions API", "password")}
        {field("ad_account_id", "ID akun iklan (opsional)", "Angka act_… dari Ads Manager. Bila diisi, Purchase hanya dikirim ke Pixel akun iklan yang diklik pembeli")}
        {field("test_code", "Kode uji (opsional)", "Isi hanya saat mengetes di Test Events, lalu kosongkan lagi")}
        <div className="flex items-center gap-3 sm:col-span-2">
          <button type="button" className="btn-2" disabled={pending} onClick={save}>{pending ? "Menyimpan…" : "Simpan Pixel"}</button>
          {editing && <button type="button" className="text-sm underline" onClick={() => { setF(EMPTY); setEditing(false); }}>Batal</button>}
          <div className="flex-1"><Notice msg={msg} /></div>
        </div>
      </div>
    </div>
  );
}
