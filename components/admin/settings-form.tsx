"use client";
import { useState } from "react";
import { saveSettingsAction } from "@/app/admin/actions";
import { ImageUpload, Notice, Thumb, useAction } from "./ui";
import { KeyFields, type Keys } from "./key-fields";

type Voucher = { code: string; type: string; value: number; min: number; max: number; label: string; until: string | null; secret?: boolean };
type S = Record<string, unknown> & { vouchers: Voucher[]; banners: { image: string; link: string; title: string }[]; trust_badges: { title: string; text: string }[] };

const KEYS = ["store_name", "store_logo", "store_cover", "store_rating", "store_followers", "store_videos", "store_stats", "chat_url", "live_url", "live_video", "live_brands", "live_offline", "live_source", "live_chat", "yt_channel", "chat_badwords", "weight_default", "badge_all", "accent", "banners", "vouchers", "trust_badges", "membership_enabled", "membership_title", "membership_text", "membership_url", "price_voucher"];
const TABS = ["Identitas", "Banner", "Voucher", "Penegasan", "Live & Membership"] as const;
const VOUCHER_TABS = [["toko", "Voucher Toko"], ["otomatis", "Voucher"]] as const;

type LiveBrands = Record<string, { url: string; video: string }>;

/** brands: brand yang dijual toko ini; brand pertama memakai Live toko, brand lain bisa punya Live sendiri. */
export function SettingsForm({ initial, keys, brands = [], carousel = false }: { initial: S; keys: Keys; brands?: { id: string; name: string }[]; carousel?: boolean }) {
  const [s, setS] = useState<S>(initial);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Identitas");
  const [vTab, setVTab] = useState<(typeof VOUCHER_TABS)[number][0]>("toko");
  const { pending, msg, exec } = useAction();
  const set = (k: string, v: unknown) => setS((x) => ({ ...x, [k]: v }));
  const txt = (k: string, label: string, o: { hint?: string; type?: string; area?: boolean } = {}) => (
    <div className={o.area ? "sm:col-span-2" : ""}>
      <label className="lbl" htmlFor={k}>{label}</label>
      {o.area
        ? <textarea id={k} className="inp" rows={3} value={String(s[k] ?? "")} onChange={(e) => set(k, e.target.value)} />
        : <input id={k} type={o.type ?? "text"} className="inp" value={String(s[k] ?? "")} onChange={(e) => set(k, e.target.value)} />}
      {o.hint && <p className="hint">{o.hint}</p>}
    </div>
  );
  const img = (k: string, label: string, folder: string) => (
    <div><span className="lbl">{label}</span><div className="flex items-end gap-3">{Boolean(s[k]) && <Thumb path={String(s[k])} onRemove={() => set(k, "")} />}<ImageUpload folder={folder} label="Unggah" onUploaded={(p) => set(k, p)} /></div></div>
  );
  const vouchers = s.vouchers ?? [];
  const priceVoucher = s.price_voucher === undefined || s.price_voucher === null ? "DISKON25" : String(s.price_voucher);
  const setVoucher = (i: number, patch: Partial<Voucher>) => set("vouchers", vouchers.map((v, j) => (j === i ? { ...v, ...patch } : v)));

  return (
    <form className="max-w-4xl space-y-4" onSubmit={(e) => {
      e.preventDefault();
      const out = Object.fromEntries(KEYS.map((k) => [k, s[k]]));
      out.price_voucher = priceVoucher; // belum pernah disimpan = DISKON25 (sama dengan toko)
      exec(() => saveSettingsAction(out as never));
    }}>
      <div role="tablist" className="flex flex-wrap gap-1 border-b border-zinc-200">
        {TABS.map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
            className={`-mb-px border-b-2 px-4 py-2 text-sm ${tab === t ? "border-brand font-medium text-brand" : "border-transparent text-zinc-600"}`}>{t}</button>
        ))}
      </div>

      <div className="card">
        {tab === "Identitas" && (
          <div className="grid gap-4 sm:grid-cols-2">
            {txt("store_name", "Nama toko")}
            {txt("badge_all", "Label di semua produk", { hint: "mis. Mall. Kosongkan untuk tanpa label." })}
            {img("store_logo", "Logo", "store")}
            {img("store_cover", "Cover header", "store")}
            {txt("store_rating", "Rating toko")}
            {txt("store_followers", "Pengikut", { hint: "Teks bebas, mis. 74,8RB" })}
            {txt("store_videos", "Jumlah video")}
            <div><label className="lbl" htmlFor="accent">Warna aksen</label><div className="flex gap-2"><input type="color" aria-label="Pilih warna" value={String(s.accent)} onChange={(e) => set("accent", e.target.value)} /><input id="accent" className="inp" value={String(s.accent)} onChange={(e) => set("accent", e.target.value)} /></div></div>
            {txt("store_stats", "Statistik toko", { area: true, hint: "Satu per baris." })}
            {txt("chat_url", "Link chat (WhatsApp dll.)", { type: "url" })}
            {txt("weight_default", "Berat default (gram)", { type: "number" })}
          </div>
        )}

        {tab === "Banner" && (
          <div className="space-y-3">
            {carousel && <p className="text-xs text-zinc-500">Banner tampil sebagai carousel di beranda. Ukuran gambar yang disarankan 1200 × 600 piksel (2:1).</p>}
            {(s.banners ?? []).map((b, i) => (
              <div key={i} className="grid items-end gap-3 rounded-lg border border-zinc-200 p-3 md:grid-cols-[auto_1fr_1fr_auto]">
                <Thumb path={b.image} />
                <div><label className="lbl text-xs">Link (opsional)</label><input className="inp" value={b.link} onChange={(e) => set("banners", s.banners.map((x, j) => (j === i ? { ...x, link: e.target.value } : x)))} /></div>
                <div><label className="lbl text-xs">Judul (opsional)</label><input className="inp" value={b.title} onChange={(e) => set("banners", s.banners.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} /></div>
                <button type="button" className="btn-danger" onClick={() => set("banners", s.banners.filter((_, j) => j !== i))}>Hapus</button>
              </div>
            ))}
            <ImageUpload folder="banners" label="Tambah banner" onUploaded={(p) => setS((x) => ({ ...x, banners: [...(x.banners ?? []), { image: p, link: "", title: "" }] }))} />
          </div>
        )}

        {tab === "Voucher" && (
          <div className="space-y-3">
            <div className="flex gap-2" role="tablist" aria-label="Jenis voucher">
              {VOUCHER_TABS.map(([key, label]) => (
                <button key={key} type="button" role="tab" aria-selected={vTab === key} onClick={() => setVTab(key)}
                  className={`rounded-full border px-4 py-1.5 text-sm ${vTab === key ? "border-brand bg-brand/10 font-medium text-brand" : "border-zinc-200 text-zinc-700 hover:bg-zinc-50"}`}>
                  {label} <span className="text-xs text-zinc-500">({vouchers.filter((v) => !!v.secret === (key === "toko")).length})</span>
                </button>
              ))}
            </div>
            {vTab === "toko" ? (
              <p className="hint">Voucher dengan kode. Tidak dipakai otomatis: pembeli mengetik kodenya di baris <strong>Voucher Toko</strong> → &quot;Masukkan kode&quot; saat checkout. Kode tidak pernah dikirim ke browser sebelum diketik pembeli.</p>
            ) : (
              <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3">
                <label className="lbl" htmlFor="price_voucher">Harga &quot;Dengan Voucher&quot; di toko</label>
                <select id="price_voucher" className="inp max-w-xs" value={priceVoucher ? "AUTO" : ""} onChange={(e) => set("price_voucher", e.target.value)}>
                  <option value="AUTO">Tampilkan (voucher terbaik yang memenuhi syarat)</option>
                  <option value="">Jangan tampilkan (harga normal)</option>
                </select>
                <p className="hint">Voucher di sini dipakai otomatis di baris <strong>Voucher</strong> checkout (potongan terbaik yang min. belanjanya terpenuhi + gratis ongkir). Toko juga memotong harga produk dengan potongan terbaik untuk 1 pcs. Contoh: potongan Rp10rb min. belanja Rp60rb hanya tampil di produk seharga Rp60rb ke atas.</p>
              </div>
            )}
            {vouchers.map((v, i) => (!!v.secret === (vTab === "toko")) && (
              <div key={i} className="grid gap-2 rounded-lg border border-zinc-200 p-3 md:grid-cols-4">
                <div><label className="lbl text-xs">Kode</label><input className="inp" required value={v.code} onChange={(e) => setVoucher(i, { code: e.target.value })} /></div>
                <div><label className="lbl text-xs">Jenis</label><select className="inp" value={v.type} onChange={(e) => setVoucher(i, { type: e.target.value })}>
                  <option value="nominal">Potongan nominal</option><option value="persen">Potongan persen</option>
                  {vTab === "otomatis" && <><option value="ongkir_cod">Gratis ongkir (COD)</option><option value="ongkir_tf">Gratis ongkir (transfer)</option></>}
                </select></div>
                <div><label className="lbl text-xs">Nilai</label><input type="number" min={0} className="inp" value={v.value} onChange={(e) => setVoucher(i, { value: Number(e.target.value) })} /></div>
                <div><label className="lbl text-xs">Label</label><input className="inp" value={v.label} onChange={(e) => setVoucher(i, { label: e.target.value })} /></div>
                <div><label className="lbl text-xs">Min. belanja</label><input type="number" min={0} className="inp" value={v.min} onChange={(e) => setVoucher(i, { min: Number(e.target.value) })} /></div>
                <div><label className="lbl text-xs">Maks. potongan (0 = tanpa batas)</label><input type="number" min={0} className="inp" value={v.max} onChange={(e) => setVoucher(i, { max: Number(e.target.value) })} /></div>
                <div><label className="lbl text-xs">Berlaku sampai</label><input type="date" className="inp" value={v.until ?? ""} onChange={(e) => setVoucher(i, { until: e.target.value || null })} /></div>
                <div className="flex items-end"><button type="button" className="btn-danger" onClick={() => set("vouchers", vouchers.filter((_, j) => j !== i))}>Hapus</button></div>
              </div>
            ))}
            <button type="button" className="btn-2" onClick={() => set("vouchers", [...vouchers, { code: "", type: "nominal", value: 0, min: 0, max: 0, label: "", until: null, ...(vTab === "toko" ? { secret: true } : {}) }])}>
              {vTab === "toko" ? "Tambah voucher toko" : "Tambah voucher"}
            </button>
          </div>
        )}

        {tab === "Penegasan" && (
          <div className="space-y-3">
            <p className="text-sm text-zinc-600">Maksimal 3 kotak, tampil di bawah header toko dan di halaman produk.</p>
            {(s.trust_badges ?? []).map((t, i) => (
              <div key={i} className="grid items-end gap-2 md:grid-cols-[1fr_1fr_auto]">
                <div><label className="lbl text-xs">Judul</label><input className="inp" required value={t.title} onChange={(e) => set("trust_badges", s.trust_badges.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} /></div>
                <div><label className="lbl text-xs">Teks</label><input className="inp" value={t.text} onChange={(e) => set("trust_badges", s.trust_badges.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))} /></div>
                <button type="button" className="btn-danger" onClick={() => set("trust_badges", s.trust_badges.filter((_, j) => j !== i))}>Hapus</button>
              </div>
            ))}
            {(s.trust_badges ?? []).length < 3 && <button type="button" className="btn-2" onClick={() => set("trust_badges", [...(s.trust_badges ?? []), { title: "", text: "" }])}>Tambah</button>}
          </div>
        )}

        {tab === "Live & Membership" && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="lbl" htmlFor="live_source">Sumber Live</label>
              <select id="live_source" className="inp" value={String(s.live_source)} onChange={(e) => set("live_source", e.target.value)}><option value="video">Video .mp4 (manual)</option><option value="youtube">YouTube Live (otomatis)</option></select>
              <p className="hint">YouTube: pop-up muncul sendiri saat channel sedang live.</p></div>
            {txt("yt_channel", "Channel YouTube", { hint: "Link channel atau @handle, mis. https://www.youtube.com/@reglowofficialindonesia" })}
            <KeyFields keys={keys} names={["YOUTUBE_API_KEY"]} />
            <div><label className="lbl" htmlFor="live_chat">Komentar di layar live</label>
              <select id="live_chat" className="inp" value={String(s.live_chat)} onChange={(e) => set("live_chat", e.target.value)}><option value="web">Komentar website (dimoderasi di Sesi Live)</option><option value="youtube">Chat YouTube</option><option value="off">Tidak ada</option></select></div>
            {txt("chat_badwords", "Kata yang ditolak di komentar", { area: true, hint: "Satu per baris atau pisah koma. Kata kasar umum sudah ditolak otomatis." })}
            {txt("live_url", brands.length > 1 ? `Link Live ${brands[0].name} (Shopee/YouTube)` : "Link Live (Shopee/YouTube)", { type: "url" })}
            {txt("live_video", brands.length > 1 ? `Video .mp4 pop-up ${brands[0].name}` : "Video .mp4 pop-up", { type: "url" })}
            {brands.slice(1).map((b) => {
              const lb = (s.live_brands ?? {}) as LiveBrands;
              const cur = lb[b.id] ?? { url: "", video: "" };
              const setB = (patch: Partial<{ url: string; video: string }>) => set("live_brands", { ...lb, [b.id]: { ...cur, ...patch } });
              return (
                <div key={b.id} className="grid gap-4 rounded border border-zinc-200 p-3 sm:col-span-2 sm:grid-cols-2">
                  <p className="text-sm font-medium sm:col-span-2">Live {b.name}</p>
                  <div><label className="lbl" htmlFor={`live_url_${b.id}`}>Link Live {b.name} (Shopee/YouTube)</label>
                    <input id={`live_url_${b.id}`} type="url" className="inp" value={cur.url} onChange={(e) => setB({ url: e.target.value })} /></div>
                  <div><label className="lbl" htmlFor={`live_video_${b.id}`}>Video .mp4 pop-up {b.name}</label>
                    <input id={`live_video_${b.id}`} type="url" className="inp" value={cur.video} onChange={(e) => setB({ video: e.target.value })} /></div>
                  <p className="hint sm:col-span-2">Tampil saat pengunjung membuka produk atau kategori {b.name}. Di beranda, Live {brands[0].name} dan {b.name} tampil bergantian. Kosong = selalu Live {brands[0].name}.</p>
                </div>
              );
            })}
            <div><label className="lbl" htmlFor="live_offline">Saat tidak sedang live</label>
              <select id="live_offline" className="inp" value={String(s.live_offline)} onChange={(e) => set("live_offline", e.target.value)}><option value="hide">Sembunyikan pop-up</option><option value="video">Tampilkan video .mp4</option></select></div>
            <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={Boolean(s.membership_enabled)} onChange={(e) => set("membership_enabled", e.target.checked)} /> Tampilkan tab Membership</label>
            {txt("membership_title", "Judul membership")}
            {txt("membership_url", "Link membership", { type: "url" })}
            {txt("membership_text", "Teks membership", { area: true })}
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
