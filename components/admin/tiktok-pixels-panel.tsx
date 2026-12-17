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
      <label className="lbl text-xs" htmlFor={`tt-${k}`}>{label}</label>
      <input id={`tt-${k}`} type={type} className="inp" value={f[k]} autoComplete={type === "password" ? "new-password" : "off"}
        readOnly={k === "key" && editing} onChange={(e) => setF((x) => ({ ...x, [k]: e.target.value }))}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); save(); } }} />
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
  return (
    <div className="space-y-4 sm:col-span-2">
      <h3 className="text-base font-semibold">Pixel TikTok</h3>
      <p className="text-sm text-zinc-600">Dipasang di toko, checkout, dan terima kasih. Lihat produk, cari, tambah ke keranjang, pilih pembayaran, chat, checkout, dan pembelian juga dikirim dari server (Events API) dengan ID event yang sama, jadi TikTok menghitungnya sekali.</p>
      <table className="w-full text-sm">
        <thead className="text-left text-zinc-600"><tr><th className="py-2">Kunci</th><th>Kode Pixel</th><th>Token Events API</th><th>Kode uji</th><th /></tr></thead>
        <tbody>
          {pixels.map((p) => (
            <tr key={p.key} className="border-t border-zinc-100">
              <td className="py-2">{p.key}</td><td>{p.pixel_code}</td>
              <td>{p.token_hint ? `••••${p.token_hint}` : <span className="text-amber-700">Belum diisi</span>}</td>
              <td>{p.test_code ? <span className="text-amber-700">{p.test_code} (event uji)</span> : "-"}</td>
              <td className="whitespace-nowrap text-right">
                <button type="button" className="mr-3 text-xs underline" onClick={() => { setF({ key: p.key, pixel_code: p.pixel_code, token: "", test_code: p.test_code }); setEditing(true); }}>Ubah</button>
                <button type="button" className="text-xs text-red-700 underline" disabled={pending}
                  onClick={() => { if (confirm(`Hapus Pixel TikTok ${p.key}?`)) exec(() => deleteTiktokPixelAction(p.key), () => router.refresh()); }}>Hapus</button>
              </td>
            </tr>
          ))}
          {!pixels.length && <tr><td colSpan={5} className="py-3 text-zinc-500">Belum ada Pixel TikTok.</td></tr>}
        </tbody>
      </table>
      <div className="grid gap-3 rounded-lg bg-zinc-50 p-3 sm:grid-cols-2">
        <p className="text-sm font-medium sm:col-span-2">{editing ? `Ubah Pixel TikTok ${f.key}` : "Tambah Pixel TikTok"}</p>
        {field("key", "Kunci", "Nama pendek, mis. utama")}
        {field("pixel_code", "Kode Pixel", "Dari TikTok Events Manager, mis. C1ABCD2EFGH3")}
        {field("token", "Token Events API", editing ? "Kosongkan bila tidak diubah" : "Events Manager → Pixel → Settings → Events API → Generate Access Token", "password")}
        {field("test_code", "Kode uji (opsional)", "Isi hanya saat mengetes di Test Events, lalu kosongkan lagi")}
        <div className="flex items-center gap-3 sm:col-span-2">
          <button type="button" className="btn-2" disabled={pending} onClick={save}>{pending ? "Menyimpan…" : "Simpan Pixel TikTok"}</button>
          {editing && <button type="button" className="text-sm underline" onClick={() => { setF(EMPTY); setEditing(false); }}>Batal</button>}
          <div className="flex-1"><Notice msg={msg} /></div>
        </div>
      </div>
    </div>
  );
}
