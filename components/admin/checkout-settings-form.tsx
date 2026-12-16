"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveCheckoutSettingsAction, saveSecretsAction } from "@/app/admin/actions";
import type { CheckoutSettings } from "@/lib/checkout/config";
import type { SecretKey } from "@/lib/checkout/secrets";
import { Notice, useAction } from "./ui";

const TABS = ["Pengiriman", "Pembayaran", "Lainnya"] as const;
type KeyState = { source: "vercel" | "admin" | "none"; hint: string };
type Keys = Record<SecretKey, KeyState>;

const LABEL: Record<SecretKey, string> = {
  MIDTRANS_SERVER_KEY: "Midtrans Server Key",
  MIDTRANS_CLIENT_KEY: "Midtrans Client Key",
  RAJAONGKIR_API_KEY: "RajaOngkir API Key",
  LINCAH_API_TOKEN: "Lincah API Token",
  LINCAH_PARTNER_ID: "Lincah Partner ID",
  LINCAH_WEBHOOK_SECRET: "Lincah Webhook Secret",
};

/** Isian kunci API: hanya bisa ditulis; yang tersimpan tampil 4 karakter terakhirnya saja. */
function KeyFields({ keys, names }: { keys: Keys; names: SecretKey[] }) {
  const router = useRouter();
  const { pending, msg, exec } = useAction();
  const [vals, setVals] = useState<Partial<Record<SecretKey, string>>>({});
  const save = (clear: SecretKey[] = []) =>
    exec(() => saveSecretsAction(vals, clear), () => { setVals({}); router.refresh(); });
  return (
    <div className="space-y-3 rounded-lg bg-zinc-50 p-3 sm:col-span-2">
      <p className="text-xs text-zinc-600">Kunci rahasia. Setelah disimpan tidak bisa dilihat lagi, hanya 4 karakter terakhir. Kosongkan bila tidak diubah.</p>
      {names.map((k) => {
        const st = keys[k];
        return (
          <div key={k}>
            <label className="lbl text-xs" htmlFor={k}>{LABEL[k]}</label>
            {st.source === "vercel" ? (
              <p className="text-sm text-green-700">Diatur di Vercel (••••{st.hint}). Hapus dari Vercel dulu bila ingin mengisi di sini.</p>
            ) : (
              <div className="flex gap-2">
                <input id={k} type="password" autoComplete="new-password" className="inp" value={vals[k] ?? ""}
                  placeholder={st.source === "admin" ? `Tersimpan (••••${st.hint})` : "Belum diisi"}
                  onChange={(e) => setVals((x) => ({ ...x, [k]: e.target.value }))} />
                {st.source === "admin" && (
                  <button type="button" className="btn-danger" disabled={pending}
                    onClick={() => { if (confirm(`Hapus ${LABEL[k]}?`)) save([k]); }}>Hapus</button>
                )}
              </div>
            )}
          </div>
        );
      })}
      <div className="flex items-center gap-3">
        <button type="button" className="btn-2" disabled={pending || !Object.values(vals).some(Boolean)} onClick={() => save()}>
          {pending ? "Menyimpan…" : "Simpan kunci"}
        </button>
        <div className="flex-1"><Notice msg={msg} /></div>
      </div>
    </div>
  );
}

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
      <span className="lbl">{label}</span>
      <div className="flex gap-2">
        <input className="inp" placeholder="Ketik min. 3 huruf, mis. Sukaraja" value={q} onChange={(e) => setQ(e.target.value)} />
        <button type="button" className="btn-2" disabled={q.trim().length < 3} onClick={search}>Cari</button>
      </div>
      {err && <p role="alert" className="mt-1 text-xs text-red-700">{err}</p>}
      {list.length > 0 && (
        <ul className="mt-2 max-h-48 overflow-auto rounded-md border border-zinc-200 text-sm">
          {list.map((d) => (
            <li key={d.code}><button type="button" className="w-full px-3 py-2 text-left hover:bg-zinc-100" onClick={() => { onPick(d.code, d.label); setList([]); }}>{d.label}</button></li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function CheckoutSettingsForm({ initial, keys, production, siteUrl }: { initial: CheckoutSettings; keys: Keys; production: boolean; siteUrl: string }) {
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
    <form className="max-w-4xl space-y-4" onSubmit={(e) => { e.preventDefault(); exec(() => saveCheckoutSettingsAction(s)); }}>
      <div role="tablist" className="flex flex-wrap gap-1 border-b border-zinc-200">
        {TABS.map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
            className={`-mb-px border-b-2 px-4 py-2 text-sm ${tab === t ? "border-brand font-medium text-brand" : "border-transparent text-zinc-600"}`}>{t}</button>
        ))}
      </div>

      <div className="card">
        {tab === "Pengiriman" && (
          <div className="grid gap-4 sm:grid-cols-2">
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
                <div><span className="lbl">Origin (gudang)</span><p className="text-sm">{s.rajaongkir_origin_label || <em className="text-amber-700">Belum diatur</em>}</p><p className="hint">ID: {s.rajaongkir_origin_id || "-"}</p></div>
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
                {txt("lincah_couriers", "Kurir Lincah", { hint: "Pisah koma, kosong = semua" })}
                <div><span className="lbl">Origin (kecamatan gudang)</span><p className="text-sm">{s.origin_district_name || <em className="text-amber-700">Belum diatur</em>}</p><p className="hint">Kode: {s.origin_district_code || "-"}</p></div>
                <DistrictPicker label="Cari kecamatan origin Lincah" onPick={(c, l) => setS((x) => ({ ...x, origin_district_code: c, origin_district_name: l }))} />
                {txt("origin_address_ref", "ID alamat pickup Lincah (address_ref)")}
                {txt("origin_contact_name", "Nama kontak gudang")}
                {txt("origin_contact_phone", "HP kontak gudang")}
                {txt("origin_print_name", "Nama pengirim di resi")}
                {txt("origin_print_phone", "HP pengirim di resi")}
                <div className="sm:col-span-2"><span className="lbl">URL webhook Lincah</span><code className="text-xs">{siteUrl}/api/checkout/lincah-webhook</code></div>
              </>
            )}

            {txt("eta_buffer", "Tambahan hari estimasi", { type: "number" })}
            {txt("eta_buffer_remote", "Tambahan hari wilayah jauh", { type: "number" })}
            {txt("eta_remote_areas", "Wilayah jauh", { hint: "Pisah koma" })}
            {txt("eta_fallback", "Estimasi bila kurir kosong", { hint: "mis. 1 atau 2-3" })}
          </div>
        )}

        {tab === "Pembayaran" && (
          <div className="grid gap-4 sm:grid-cols-2">
            <KeyFields keys={keys} names={["MIDTRANS_SERVER_KEY", "MIDTRANS_CLIENT_KEY"]} />
            <p className="text-sm sm:col-span-2">Mode Midtrans: <strong>{production ? "Production" : "Sandbox"}</strong> <span className="text-zinc-500">(diatur di Vercel: MIDTRANS_PRODUCTION)</span></p>
            {chk("cod_enabled", "Aktifkan COD (bayar di tempat)")}
            {txt("service_fee_percent", "Biaya layanan COD (%)", { type: "number", hint: "Hanya untuk COD, dari (produk + ongkir) setelah voucher, dibulatkan ke atas." })}
            {txt("midtrans_enabled_payments", "Metode Midtrans yang ditampilkan", { hint: "Kosong = semua. mis. other_qris,gopay,bca_va" })}
            {txt("midtrans_expiry_minutes", "Batas waktu bayar (menit)", { type: "number" })}
            <div className="sm:col-span-2"><span className="lbl">URL notifikasi Midtrans</span><code className="text-xs">{siteUrl}/api/checkout/midtrans-notify</code><p className="hint">Dikirim otomatis per transaksi; pengaturan dashboard Midtrans tidak perlu diubah.</p></div>
          </div>
        )}

        {tab === "Lainnya" && (
          <div className="grid gap-4 sm:grid-cols-2">
            {txt("admin_whatsapp", "WhatsApp admin", { hint: "Untuk tombol konfirmasi pembeli. mis. 6281234567890" })}
            {txt("thankyou_wa_text", "Teks pesan WhatsApp", { hint: "{kode} diganti nomor pesanan" })}
          </div>
        )}
      </div>

      <div className="flex items-center gap-3">
        <button className="btn" disabled={pending}>{pending ? "Menyimpan…" : "Simpan Pengaturan"}</button>
        <div className="flex-1"><Notice msg={msg} /></div>
      </div>
    </form>
  );
}
