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
    <form className="flex flex-col gap-5" onSubmit={(e) => {
      e.preventDefault();
      const out = Object.fromEntries(KEYS.map((k) => [k, s[k]]));
      out.price_voucher = priceVoucher; // belum pernah disimpan = DISKON25 (sama dengan toko)
      exec(() => saveSettingsAction(out as never));
    }}>
      <div role="tablist" aria-label="Bagian pengaturan" className="seg self-start">
        {TABS.map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>

      <div className="max-w-5xl space-y-5">
        {tab === "Identitas" && (
          <>
          <section className="card">
            <h2 className="h2">Nama dan tampilan</h2>
            <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
              {txt("store_name", "Nama toko")}
              {txt("badge_all", "Label di semua produk", { hint: "mis. Mall. Kosongkan untuk tanpa label." })}
              {img("store_logo", "Logo", "store")}
              {img("store_cover", "Cover header", "store")}
              <div><label className="lbl" htmlFor="accent">Warna aksen</label><div className="flex gap-2"><input type="color" aria-label="Pilih warna" className="h-[42px] w-14 shrink-0 cursor-pointer rounded-[10px] border border-zinc-300 bg-white p-1" value={String(s.accent)} onChange={(e) => set("accent", e.target.value)} /><input id="accent" className="inp" value={String(s.accent)} onChange={(e) => set("accent", e.target.value)} /></div></div>
            </div>
          </section>
          <section className="card">
            <h2 className="h2">Angka di profil toko</h2>
            <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
              {txt("store_rating", "Rating toko")}
              {txt("store_followers", "Pengikut", { hint: "Teks bebas, mis. 74,8RB" })}
              {txt("store_videos", "Jumlah video")}
              {txt("store_stats", "Statistik toko", { area: true, hint: "Satu per baris." })}
            </div>
          </section>
          <section className="card">
            <h2 className="h2">Kontak dan pengiriman</h2>
            <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
              {txt("chat_url", "Link chat (WhatsApp dll.)", { type: "url" })}
              {txt("weight_default", "Berat default (gram)", { type: "number" })}
            </div>
          </section>
          </>
        )}

        {tab === "Banner" && (
          <section className="card">
            <h2 className="h2">Banner beranda</h2>
            {carousel && <p className="mb-4 text-[13px] text-zinc-500">Tampil bergantian di beranda. Ukuran gambar yang disarankan 1200 x 600 piksel (2:1).</p>}
            {!(s.banners ?? []).length && <p className="mb-4 text-[13px] text-zinc-500">Belum ada banner. Tekan Tambah banner untuk mengunggah gambar pertama.</p>}
            <div>
            {(s.banners ?? []).map((b, i) => (
              <div key={i} className="grid items-end gap-4 border-t border-zinc-200 py-4 first:border-t-0 first:pt-0 md:grid-cols-[auto_1fr_1fr_auto]">
                <Thumb path={b.image} />
                <label className="block"><span className="lbl">Link (opsional)</span><input className="inp" value={b.link} onChange={(e) => set("banners", s.banners.map((x, j) => (j === i ? { ...x, link: e.target.value } : x)))} /></label>
                <label className="block"><span className="lbl">Judul (opsional)</span><input className="inp" value={b.title} onChange={(e) => set("banners", s.banners.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} /></label>
                <button type="button" className="btn-danger justify-self-start" aria-label={`Hapus banner ${i + 1}`} onClick={() => set("banners", s.banners.filter((_, j) => j !== i))}>Hapus</button>
              </div>
            ))}
            </div>
            <ImageUpload folder="banners" label="Tambah banner" onUploaded={(p) => setS((x) => ({ ...x, banners: [...(x.banners ?? []), { image: p, link: "", title: "" }] }))} />
          </section>
        )}

        {tab === "Voucher" && (
          <section className="card space-y-4">
            <div className="seg" role="tablist" aria-label="Jenis voucher">
              {VOUCHER_TABS.map(([key, label]) => (
                <button key={key} type="button" role="tab" aria-selected={vTab === key} onClick={() => setVTab(key)}>
                  {label} <span className="font-normal">({vouchers.filter((v) => !!v.secret === (key === "toko")).length})</span>
                </button>
              ))}
            </div>
            {vTab === "toko" ? (
              <p className="max-w-[80ch] text-[13px] text-zinc-500">Voucher dengan kode. Tidak dipakai otomatis: pembeli mengetik kodenya di baris <strong>Voucher Toko</strong>, &quot;Masukkan kode&quot;, saat checkout. Kode tidak pernah dikirim ke browser sebelum diketik pembeli.</p>
            ) : (
              <div>
                <label className="lbl" htmlFor="price_voucher">Harga &quot;Dengan Voucher&quot; di toko</label>
                <select id="price_voucher" className="inp max-w-md" value={priceVoucher ? "AUTO" : ""} onChange={(e) => set("price_voucher", e.target.value)}>
                  <option value="AUTO">Tampilkan (voucher terbaik yang memenuhi syarat)</option>
                  <option value="">Jangan tampilkan (harga normal)</option>
                </select>
                <p className="hint max-w-[80ch]">Voucher di sini dipakai otomatis di baris <strong>Voucher</strong> checkout (potongan terbaik yang min. belanjanya terpenuhi + gratis ongkir). Toko juga memotong harga produk dengan potongan terbaik untuk 1 pcs. Contoh: potongan Rp10rb min. belanja Rp60rb hanya tampil di produk seharga Rp60rb ke atas.</p>
              </div>
            )}
            {vouchers.map((v, i) => (!!v.secret === (vTab === "toko")) && (
              <div key={i} className="grid items-end gap-4 border-t border-zinc-200 pt-4 sm:grid-cols-2 lg:grid-cols-4">
                <label className="block"><span className="lbl">Kode</span><input className="inp" required value={v.code} onChange={(e) => setVoucher(i, { code: e.target.value })} /></label>
                <label className="block"><span className="lbl">Jenis</span><select className="inp" value={v.type} onChange={(e) => setVoucher(i, { type: e.target.value })}>
                  <option value="nominal">Potongan nominal</option><option value="persen">Potongan persen</option>
                  {vTab === "otomatis" && <><option value="ongkir_cod">Gratis ongkir (COD)</option><option value="ongkir_tf">Gratis ongkir (transfer)</option></>}
                </select></label>
                <label className="block"><span className="lbl">Nilai</span><input type="number" min={0} className="inp" value={v.value} onChange={(e) => setVoucher(i, { value: Number(e.target.value) })} /></label>
                <label className="block"><span className="lbl">Label</span><input className="inp" value={v.label} onChange={(e) => setVoucher(i, { label: e.target.value })} /></label>
                <label className="block"><span className="lbl">Min. belanja</span><input type="number" min={0} className="inp" value={v.min} onChange={(e) => setVoucher(i, { min: Number(e.target.value) })} /></label>
                <label className="block"><span className="lbl">Maks. potongan (0: tanpa batas)</span><input type="number" min={0} className="inp" value={v.max} onChange={(e) => setVoucher(i, { max: Number(e.target.value) })} /></label>
                <label className="block"><span className="lbl">Berlaku sampai</span><input type="date" className="inp" value={v.until ?? ""} onChange={(e) => setVoucher(i, { until: e.target.value || null })} /></label>
                <div className="flex items-end"><button type="button" className="btn-danger" aria-label={`Hapus voucher ${v.code || i + 1}`} onClick={() => set("vouchers", vouchers.filter((_, j) => j !== i))}>Hapus</button></div>
              </div>
            ))}
            {!vouchers.some((v) => !!v.secret === (vTab === "toko")) && <p className="border-t border-zinc-200 pt-4 text-[13px] text-zinc-500">Belum ada voucher di bagian ini.</p>}
            <button type="button" className="btn-2" onClick={() => set("vouchers", [...vouchers, { code: "", type: "nominal", value: 0, min: 0, max: 0, label: "", until: null, ...(vTab === "toko" ? { secret: true } : {}) }])}>
              {vTab === "toko" ? "Tambah voucher toko" : "Tambah voucher"}
            </button>
          </section>
        )}

        {tab === "Penegasan" && (
          <section className="card">
            <h2 className="h2">Kotak penegasan</h2>
            <p className="mb-4 text-[13px] text-zinc-500">Maksimal 3 kotak, tampil di bawah header toko dan di halaman produk.</p>
            <div>
            {(s.trust_badges ?? []).map((t, i) => (
              <div key={i} className="grid items-end gap-4 border-t border-zinc-200 py-4 first:border-t-0 first:pt-0 md:grid-cols-[1fr_1fr_auto]">
                <label className="block"><span className="lbl">Judul</span><input className="inp" required value={t.title} onChange={(e) => set("trust_badges", s.trust_badges.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} /></label>
                <label className="block"><span className="lbl">Teks</span><input className="inp" value={t.text} onChange={(e) => set("trust_badges", s.trust_badges.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))} /></label>
                <button type="button" className="btn-danger justify-self-start" aria-label={`Hapus kotak ${t.title || i + 1}`} onClick={() => set("trust_badges", s.trust_badges.filter((_, j) => j !== i))}>Hapus</button>
              </div>
            ))}
            </div>
            {(s.trust_badges ?? []).length < 3 && <button type="button" className="btn-2" onClick={() => set("trust_badges", [...(s.trust_badges ?? []), { title: "", text: "" }])}>Tambah kotak</button>}
          </section>
        )}

        {tab === "Live & Membership" && (
          <>
          <section className="card">
            <h2 className="h2">Siaran Live</h2>
            <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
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
                <div key={b.id} className="grid gap-x-5 gap-y-4 border-t border-zinc-200 pt-4 sm:col-span-2 sm:grid-cols-2">
                  <p className="text-[13px] font-bold sm:col-span-2">Live {b.name}</p>
                  <div><label className="lbl" htmlFor={`live_url_${b.id}`}>Link Live {b.name} (Shopee/YouTube)</label>
                    <input id={`live_url_${b.id}`} type="url" className="inp" value={cur.url} onChange={(e) => setB({ url: e.target.value })} /></div>
                  <div><label className="lbl" htmlFor={`live_video_${b.id}`}>Video .mp4 pop-up {b.name}</label>
                    <input id={`live_video_${b.id}`} type="url" className="inp" value={cur.video} onChange={(e) => setB({ video: e.target.value })} /></div>
                  <p className="hint sm:col-span-2">Tampil saat pengunjung membuka produk atau kategori {b.name}. Di beranda, Live {brands[0].name} dan {b.name} tampil bergantian. Kosong berarti selalu Live {brands[0].name}.</p>
                </div>
              );
            })}
            <div><label className="lbl" htmlFor="live_offline">Saat tidak sedang live</label>
              <select id="live_offline" className="inp" value={String(s.live_offline)} onChange={(e) => set("live_offline", e.target.value)}><option value="hide">Sembunyikan pop-up</option><option value="video">Tampilkan video .mp4</option></select></div>
            </div>
          </section>
          <section className="card">
            <h2 className="h2">Membership</h2>
            <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
            <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={Boolean(s.membership_enabled)} onChange={(e) => set("membership_enabled", e.target.checked)} /> Tampilkan tab Membership</label>
            {txt("membership_title", "Judul membership")}
            {txt("membership_url", "Link membership", { type: "url" })}
            {txt("membership_text", "Teks membership", { area: true })}
            </div>
          </section>
          </>
        )}
      </div>

      <div className="savebar">
        <button className="btn" disabled={pending}>{pending ? "Menyimpan…" : "Simpan Pengaturan"}</button>
        <div className="flex-1"><Notice msg={msg} /></div>
      </div>
    </form>
  );
}
