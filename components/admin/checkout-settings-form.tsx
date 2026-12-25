"use client";
import { PROVINCES } from "@/lib/checkout/region";
import { useState } from "react";
import { refreshMidtransChannelsAction, saveCheckoutSettingsAction } from "@/app/admin/actions";
import type { ActiveInfo } from "@/lib/checkout/active-methods";
import { KeyFields, type Keys } from "./key-fields";
import { PixelsPanel } from "./pixels-panel";
import { TiktokPixelsPanel, type AdminTiktokPixel } from "./tiktok-pixels-panel";
import type { CheckoutSettings } from "@/lib/checkout/config";
import { Notice, useAction } from "./ui";

const TABS = ["Pengiriman", "Pembayaran", "Tracking", "Lainnya"] as const;
/** Cari kecamatan lewat endpoint checkout (penyedia ongkir aktif) lalu isi kode + label. */
function DistrictPicker({ label, onPick }: { label: string; onPick: (code: string, label: string) => void }) {
  const [q, setQ] = useState("");
  const [list, setList] = useState<{ code: string; label: string }[]>([]);
  const [err, setErr] = useState("");
  async function search() {
    setErr("");
    const r = await fetch(`/api/checkout/districts?q=${encodeURIComponent(q)}`, { cache: "no-store" });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || !d.success) { setErr(d.message ?? "Gagal mencari."); setList([]); return; }
    setList(d.data);
    if (!d.data.length) setErr("Tidak ditemukan.");
  }
  return (
    <div className="sm:col-span-2">
      <label className="lbl" htmlFor="district-q">{label}</label>
      <div className="flex gap-2">
        <input id="district-q" className="inp" placeholder="Ketik min. 3 huruf, mis. Sukaraja" value={q} onChange={(e) => setQ(e.target.value)} />
        <button type="button" className="btn-2" disabled={q.trim().length < 3} onClick={search}>Cari</button>
      </div>
      {err && <p role="alert" className="mt-1 text-xs text-red-700">{err}</p>}
      {list.length > 0 && (
        <ul className="mt-2 max-h-48 overflow-auto rounded-[10px] border border-zinc-200 text-sm">
          {list.map((d) => (
            <li key={d.code}><button type="button" className="w-full px-3 py-2 text-left hover:bg-zinc-100" onClick={() => { onPick(d.code, d.label); setList([]); }}>{d.label}</button></li>
          ))}
        </ul>
      )}
    </div>
  );
}

type AdminPixel = { key: string; pixel_id: string; test_code: string; token_hint: string };

export function CheckoutSettingsForm({ initial, keys, scsKey, production, siteUrl, pixels, tiktok, active }: { initial: CheckoutSettings; keys: Keys; scsKey: boolean; production: boolean; siteUrl: string; pixels: AdminPixel[]; tiktok: AdminTiktokPixel[]; active: ActiveInfo | null }) {
  const [s, setS] = useState<CheckoutSettings>(initial);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Pengiriman");
  const { pending, msg, exec } = useAction();
  const set = <K extends keyof CheckoutSettings>(k: K, v: CheckoutSettings[K]) => setS((x) => ({ ...x, [k]: v }));
  const txt = (k: keyof CheckoutSettings, label: string, o: { hint?: string; type?: string } = {}) => (
    <div>
      <label className="lbl" htmlFor={k}>{label}</label>
      <input id={k} type={o.type ?? "text"} className="inp" value={String(s[k] ?? "")}
        onChange={(e) => set(k, (o.type === "number" ? Number(e.target.value) : e.target.value) as never)} />
      {o.hint && <p className="hint">{o.hint}</p>}
    </div>
  );
  const chk = (k: keyof CheckoutSettings, label: string) => (
    <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={Boolean(s[k])} onChange={(e) => set(k, e.target.checked as never)} /> {label}</label>
  );

  return (
    <form className="flex flex-col gap-5" onSubmit={(e) => { e.preventDefault(); exec(() => saveCheckoutSettingsAction(s)); }}>
      <div role="tablist" aria-label="Bagian pengaturan checkout" className="seg self-start">
        {TABS.map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>

      <div className="max-w-5xl space-y-5">
        {tab === "Pengiriman" && (
          <>
          <section className="card">
            <h2 className="h2">Ongkir dan kurir</h2>
            <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
            <div>
              <label className="lbl" htmlFor="shipping_provider">Penyedia ongkir</label>
              <select id="shipping_provider" className="inp" value={s.shipping_provider} onChange={(e) => set("shipping_provider", e.target.value as CheckoutSettings["shipping_provider"])}>
                <option value="rajaongkir">RajaOngkir</option><option value="lincah">Lincah</option>
              </select>
              <p className="hint">Simpan dulu setelah mengganti, baru cari kecamatan origin.</p>
            </div>
            {txt("hide_services", "Layanan disembunyikan", { hint: "Kode layanan, pisah koma. mis. JTR, SPS" })}

            {s.shipping_provider === "rajaongkir" ? (
              <>
                <KeyFields keys={keys} names={["RAJAONGKIR_API_KEY"]} />
                {txt("rajaongkir_couriers", "Kurir RajaOngkir", { hint: "Pisah titik dua, mis. jne:jnt:sicepat" })}
                <div><span className="lbl">Origin (gudang)</span><p className="text-sm">{s.rajaongkir_origin_label || <span className="badge b-warn">Belum diatur</span>}</p><p className="hint">ID: {s.rajaongkir_origin_id || "-"}</p></div>
                <DistrictPicker label="Cari origin RajaOngkir" onPick={(c, l) => setS((x) => ({ ...x, rajaongkir_origin_id: c, rajaongkir_origin_label: l }))} />
              </>
            ) : (
              <>
                <KeyFields keys={keys} names={["LINCAH_API_TOKEN", "LINCAH_PARTNER_ID", "LINCAH_WEBHOOK_SECRET"]} />
                {chk("lincah_sandbox", "Mode sandbox (dev-api.lincah.id)")}
                {chk("lincah_auto_ship", "Buat pengiriman otomatis setelah lunas")}
                <div><label className="lbl" htmlFor="lincah_sender_type">Cara kirim</label>
                  <select id="lincah_sender_type" className="inp" value={s.lincah_sender_type} onChange={(e) => set("lincah_sender_type", e.target.value as CheckoutSettings["lincah_sender_type"])}>
                    <option value="picked up">Dijemput kurir</option><option value="drop off">Antar ke agen</option></select></div>
                {txt("lincah_couriers", "Kurir Lincah", { hint: "Pisah koma, kosong berarti semua" })}
                <h3 className="border-t border-zinc-200 pt-4 text-[13px] font-bold sm:col-span-2">Gudang</h3>
                <div><span className="lbl">Origin (kecamatan gudang)</span><p className="text-sm">{s.origin_district_name || <span className="badge b-warn">Belum diatur</span>}</p><p className="hint">Kode: {s.origin_district_code || "-"}</p></div>
                <DistrictPicker label="Cari kecamatan origin Lincah" onPick={(c, l) => setS((x) => ({ ...x, origin_district_code: c, origin_district_name: l }))} />
                {txt("origin_address_ref", "ID alamat pickup Lincah (address_ref)")}
                {txt("origin_contact_name", "Nama kontak gudang")}
                {txt("origin_contact_phone", "HP kontak gudang")}
                {txt("origin_print_name", "Nama pengirim di resi")}
                {txt("origin_print_phone", "HP pengirim di resi")}
                <div className="sm:col-span-2"><span className="lbl">URL webhook Lincah</span><code className="code block rounded-[10px] bg-zinc-50 px-3 py-2.5 [overflow-wrap:anywhere]">{siteUrl}/api/checkout/lincah-webhook</code></div>
              </>
            )}

            </div>
          </section>
          <section className="card">
            <h2 className="h2">Estimasi tiba</h2>
            <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
            {txt("eta_buffer", "Tambahan hari estimasi", { type: "number" })}
            {txt("eta_buffer_remote", "Tambahan hari wilayah jauh", { type: "number" })}
            {txt("eta_remote_areas", "Wilayah jauh", { hint: "Pisah koma" })}
            {txt("eta_fallback", "Estimasi bila kurir kosong", { hint: "mis. 1 atau 2-3" })}
            </div>
          </section>
          </>
        )}

        {tab === "Pembayaran" && (
          <>
          <section className="card">
            <h2 className="h2">Midtrans</h2>
            <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
            <KeyFields keys={keys} names={["MIDTRANS_SERVER_KEY", "MIDTRANS_CLIENT_KEY"]} />
            <p className="text-sm sm:col-span-2">Mode Midtrans: <strong>{production ? "Production" : "Sandbox"}</strong> <span className="text-zinc-500">(diatur di Vercel: MIDTRANS_PRODUCTION)</span></p>
            <MidtransChannels initial={active} />
            {txt("midtrans_enabled_payments", "Batasi metode yang ditampilkan (opsional)", { hint: "Kosong berarti semua metode yang aktif di Midtrans. Isi untuk menyembunyikan sebagian, mis. other_qris,gopay,bca_va" })}
            {txt("midtrans_expiry_minutes", "Batas waktu bayar (menit)", { type: "number" })}
            <div className="sm:col-span-2"><span className="lbl">URL notifikasi Midtrans</span><code className="code block rounded-[10px] bg-zinc-50 px-3 py-2.5 [overflow-wrap:anywhere]">{siteUrl}/api/checkout/midtrans-notify</code><p className="hint">Dikirim otomatis per transaksi; pengaturan dashboard Midtrans tidak perlu diubah.</p></div>
            </div>
          </section>
          <section className="card">
            <h2 className="h2">COD dan biaya</h2>
            <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
            {chk("cod_enabled", "Aktifkan COD (bayar di tempat)")}
            {txt("service_fee_percent", "Biaya layanan COD (%)", { type: "number", hint: "Hanya untuk COD, dari (produk + ongkir) setelah voucher, dibulatkan ke atas." })}
            {txt("other_fee", "Biaya lainnya (Rp)", { type: "number", hint: "Nominal tetap untuk semua order, COD maupun transfer. Tampil sebagai \"Biaya Lainnya\" di rincian pembayaran. 0 berarti tidak ada." })}
            <details className="sm:col-span-2">
              <summary className="lbl cursor-pointer">Provinsi tanpa COD, transfer saja ({(s.cod_blocked_provinces ?? []).length} dipilih)</summary>
              <p className="hint mb-2">Pembeli dari provinsi yang dicentang hanya bisa bayar transfer. Pilihan COD disembunyikan di checkout dan ditolak di server.</p>
              <div className="grid grid-cols-1 gap-x-4 gap-y-2 text-sm min-[420px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
                {PROVINCES.map((p) => {
                  const on = (s.cod_blocked_provinces ?? []).includes(p);
                  return (
                    <label key={p} className="flex items-center gap-2">
                      <input type="checkbox" checked={on}
                        onChange={() => set("cod_blocked_provinces", (on ? (s.cod_blocked_provinces ?? []).filter((x) => x !== p) : [...(s.cod_blocked_provinces ?? []), p]) as never)} />
                      {p}
                    </label>
                  );
                })}
              </div>
            </details>
            </div>
          </section>
          <section className="card">
            <h2 className="h2">Poin dan kontak</h2>
            <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
            {txt("points_since", "Poin pelanggan berlaku sejak (YYYY-MM-DD)", { hint: "Tiap Rp1.000 harga produk dapat 50 poin, masuk saat pesanan diterima; 1 poin senilai Rp1 untuk tukar produk di /akun. Kosong berarti poin mati." })}
            {txt("instagram_url", "Link Instagram (menu Hubungi Kami)", { hint: "mis. https://www.instagram.com/reglow.official. Kosong berarti tidak tampil." })}
            {txt("tiktok_url", "Link TikTok (menu Hubungi Kami)", { hint: "mis. https://www.tiktok.com/@reglowindonesia.id. Kosong berarti tidak tampil." })}
            </div>
          </section>
          </>
        )}

        {tab === "Tracking" && <><PixelsPanel pixels={pixels} /><TiktokPixelsPanel pixels={tiktok} /></>}

        {tab === "Lainnya" && (
          <>
          <section className="card">
            <h2 className="h2">Tombol WhatsApp</h2>
            <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
              {txt("admin_whatsapp", "WhatsApp admin", { hint: "Untuk tombol konfirmasi pembeli. mis. 6281234567890" })}
              {txt("thankyou_wa_text", "Teks pesan WhatsApp", { hint: "{kode} diganti nomor pesanan" })}
            </div>
          </section>
          <section className="card">
            <h2 className="h2">WhatsApp otomatis ke pembeli</h2>
            <p className="mb-4 max-w-[80ch] text-[13px] text-zinc-500">Setelah order COD dibuat atau order online lunas, situs memanggil n8n yang mengirim WhatsApp: ucapan terima kasih dan link pantau pesanan di /akun (pelanggan baru juga mendapat link buat password). Sekali per order. Kosongkan untuk mematikan.</p>
            <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
              <KeyFields keys={keys} names={["WA_ACCESS_WEBHOOK_URL", "WA_ACCESS_WEBHOOK_SECRET", "WA_REMINDER_WEBHOOK_URL"]} />
            </div>
          </section>
          <section className="card">
            <h2 className="h2">Kirim order ke SCS</h2>
            <p className="mb-4 max-w-[80ch] text-[13px] text-zinc-500">Order COD dikirim begitu dibuat, order transfer setelah lunas. Masuk ke SCS di tab Order Website dengan status Menunggu dicek.</p>
            <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
              <p className="text-sm sm:col-span-2">Kunci API: <strong>{scsKey ? "Terpasang" : "Belum diisi"}</strong> <span className="text-zinc-500">(diatur di Vercel: SCS_API_KEY)</span></p>
              {txt("scs_since", "Kirim otomatis sejak tanggal", { type: "date", hint: "Kosong berarti mati. Pilih tanggal yang ordernya belum diinput manual ke SCS supaya tidak dobel, paling aman besok." })}
            </div>
          </section>
          </>
        )}
      </div>

      <div className="savebar">
        <button className="btn" disabled={pending}>{pending ? "Menyimpan…" : "Simpan Pengaturan"}</button>
        <span className="text-xs text-zinc-500">Kunci rahasia dan Pixel disimpan lewat tombolnya sendiri.</span>
        <div className="flex-1"><Notice msg={msg} /></div>
      </div>
    </form>
  );
}

/** Metode yang aktif di akun Midtrans: dibaca otomatis tiap 6 jam, atau sekarang lewat tombol. */
function MidtransChannels({ initial }: { initial: ActiveInfo | null }) {
  const [info, setInfo] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function refresh() {
    setBusy(true); setErr("");
    const r = await refreshMidtransChannelsAction();
    setBusy(false);
    if (r.ok && r.data) setInfo(r.data); else if (!r.ok) setErr(r.error);
  }
  return (
    <div className="rounded-[10px] bg-zinc-50 p-4 sm:col-span-2">
      <div className="flex flex-wrap items-center gap-3">
        <span className="lbl mb-0">Metode yang tampil di checkout (aktif di Midtrans)</span>
        <button type="button" className="btn-2" onClick={refresh} disabled={busy}>{busy ? "Mengambil…" : "Ambil dari Midtrans"}</button>
      </div>
      {info ? (
        <p className="mt-2 text-sm">
          {info.labels.length ? info.labels.join(", ") : "Tidak ada metode yang dikenali; checkout menampilkan semua metode."}
          <span className="block text-xs text-zinc-500">Diambil {new Date(info.at).toLocaleString("id-ID")}. Diperbarui otomatis tiap 6 jam.</span>
        </p>
      ) : <p className="mt-2 text-sm text-zinc-600">Belum pernah diambil. Checkout akan mengambilnya otomatis saat dibuka, atau klik tombol di atas.</p>}
      {err && <p role="alert" className="mt-1 text-sm text-red-700">{err}</p>}
    </div>
  );
}
