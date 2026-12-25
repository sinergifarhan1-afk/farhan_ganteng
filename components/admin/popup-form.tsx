"use client";
import { useState } from "react";
import { savePopupAction } from "@/app/admin/push-actions";
import type { PopupInput } from "@/lib/push/popup";
import { CARTS, DEVICES, impossible, PAGE_KEYS, PAGES, TRIGGER_KEYS, TRIGGERS, VISITORS, type Page, type Trigger } from "@/lib/push/rules";
import { ImageUpload, media, Notice, Thumb, useAction } from "./ui";

function Choice<T extends string>({ id, label, value, options, onChange }: { id: string; label: string; value: T; options: Record<T, string>; onChange: (v: T) => void }) {
  return (
    <div><label className="lbl" htmlFor={id}>{label}</label>
      <select id={id} className="inp" value={value} onChange={(e) => onChange(e.target.value as T)}>{(Object.entries(options) as [T, string][]).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
    </div>
  );
}

export function PopupForm({ id, initial, onSaved, onCancel }: { id: number | null; initial: PopupInput; onSaved: (text: string) => void; onCancel: () => void }) {
  const { pending, msg, setMsg, exec } = useAction();
  const [p, setP] = useState(initial);
  const set = (v: Partial<PopupInput>) => { setP((x) => ({ ...x, ...v })); setMsg(null); };
  const t = TRIGGERS[p.trigger_type];
  const never = impossible(p);
  const toggle = (k: Page) => set({ pages: p.pages.includes(k) ? p.pages.filter((x) => x !== k) : [...p.pages, k] });
  return (
    <form className="card grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]"
      onSubmit={(e) => { e.preventDefault(); exec(async () => { const r = await savePopupAction(id, p); if (r.ok) onSaved(r.message ?? "Tersimpan."); return r; }); }}>
      <div className="flex min-w-0 flex-col gap-4">
        <h2 className="h2 mb-0">{id === null ? "Pop-up baru" : `Ubah ${initial.name}`}</h2>
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_140px]">
          <div><label className="lbl" htmlFor="pp-name">Nama</label><input id="pp-name" className="inp" maxLength={60} required value={p.name} onChange={(e) => set({ name: e.target.value })} /><p className="hint">Hanya terlihat di admin.</p></div>
          <div><label className="lbl" htmlFor="pp-prio">Prioritas</label><input id="pp-prio" type="number" min={0} max={100} required className="inp" value={Number.isNaN(p.priority) ? "" : p.priority} onChange={(e) => set({ priority: e.target.valueAsNumber })} /><p className="hint">0 sampai 100, terbesar menang.</p></div>
        </div>
        <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={p.enabled} onChange={(e) => set({ enabled: e.target.checked })} /> Aktif</label>

        <fieldset className="flex flex-col gap-4 border-t border-zinc-200 pt-4">
          <legend className="sr-only">Kapan muncul</legend>
          <h3 className="h2 mb-0" aria-hidden="true">Kapan muncul</h3>
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_140px]">
            <div><label className="lbl" htmlFor="pp-trigger">Pemicu</label>
              <select id="pp-trigger" className="inp" value={p.trigger_type} onChange={(e) => { const k = e.target.value as Trigger; set({ trigger_type: k, trigger_value: TRIGGERS[k].initial }); }}>{TRIGGER_KEYS.map((k) => <option key={k} value={k}>{TRIGGERS[k].label}</option>)}</select>
              {t.help && <p className="hint">{t.help}</p>}
            </div>
            {t.unit && <div><label className="lbl" htmlFor="pp-value">Berapa {t.unit}</label><input id="pp-value" type="number" className="inp" required min={t.min} max={t.max} value={Number.isNaN(p.trigger_value) ? "" : p.trigger_value} onChange={(e) => set({ trigger_value: e.target.valueAsNumber })} /><p className="hint">{t.min} sampai {t.max}.</p></div>}
          </div>
          <div>
            <span className="lbl" id="pp-pages">Halaman</span>
            <div role="group" aria-labelledby="pp-pages" className="flex flex-wrap gap-x-5 gap-y-1">
              {PAGE_KEYS.map((k) => <label key={k} className="flex items-center gap-2 py-1 text-sm"><input type="checkbox" checked={p.pages.includes(k)} onChange={() => toggle(k)} />{PAGES[k]}</label>)}
            </div>
            <p className="hint">Tidak ada yang dicentang berarti semua halaman itu. Checkout, pembayaran, kuis, dan scan wajah tidak pernah diberi pop-up.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Choice id="pp-device" label="Perangkat" value={p.device} options={DEVICES} onChange={(device) => set({ device })} />
            <Choice id="pp-visitor" label="Pengunjung" value={p.visitor} options={VISITORS} onChange={(visitor) => set({ visitor })} />
            <Choice id="pp-cart" label="Keranjang" value={p.cart} options={CARTS} onChange={(cart) => set({ cart })} />
          </div>
          {never && <Notice msg={{ ok: false, text: never }} />}
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_140px]">
            <Choice id="pp-freq" label="Batas untuk orang yang sama" value={p.frequency} options={{ session: "Sekali per kunjungan", days: "Sekali dalam beberapa hari" }} onChange={(frequency) => set({ frequency })} />
            {p.frequency === "days" && <div><label className="lbl" htmlFor="pp-days">Berapa hari</label><input id="pp-days" type="number" className="inp" required min={1} max={365} value={Number.isNaN(p.freq_days) ? "" : p.freq_days} onChange={(e) => set({ freq_days: e.target.valueAsNumber })} /></div>}
          </div>
          <div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={p.stop_on_click} onChange={(e) => set({ stop_on_click: e.target.checked })} /> Berhenti setelah diklik</label>
            <p className="hint">Batas ini diulang dari awal bila judul, teks, gambar, atau tombolnya diubah.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="lbl" htmlFor="pp-start">Mulai (WIB)</label><input id="pp-start" type="datetime-local" className="inp" value={p.starts_at ?? ""} onChange={(e) => set({ starts_at: e.target.value || null })} /><p className="hint">Kosong berarti langsung berlaku.</p></div>
            <div><label className="lbl" htmlFor="pp-end">Selesai (WIB)</label><input id="pp-end" type="datetime-local" className="inp" value={p.ends_at ?? ""} onChange={(e) => set({ ends_at: e.target.value || null })} /><p className="hint">Kosong berarti sampai dimatikan.</p></div>
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-4 border-t border-zinc-200 pt-4">
          <legend className="sr-only">Isi pop-up</legend>
          <h3 className="h2 mb-0" aria-hidden="true">Isi pop-up</h3>
          <div><label className="lbl" htmlFor="pp-title">Judul</label><input id="pp-title" className="inp" maxLength={80} required={p.enabled} value={p.title} onChange={(e) => set({ title: e.target.value })} /></div>
          <div><label className="lbl" htmlFor="pp-body">Teks</label><textarea id="pp-body" className="inp" rows={3} maxLength={300} value={p.body} onChange={(e) => set({ body: e.target.value })} /><p className="hint">{p.body.length} dari 300 karakter.</p></div>
          <div>
            <span className="lbl">Gambar (boleh kosong)</span>
            <div className="flex items-end gap-3">
              {p.image && <Thumb path={p.image} onRemove={() => set({ image: null })} />}
              <ImageUpload folder="popup" label={p.image ? "Ganti gambar" : "Unggah gambar"} onUploaded={(image) => set({ image })} />
            </div>
            <p className="hint">Mendatar 16:9, misalnya 1200 x 675.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="lbl" htmlFor="pp-btn">Tulisan tombol</label><input id="pp-btn" className="inp" maxLength={30} value={p.button_label} onChange={(e) => set({ button_label: e.target.value })} /></div>
            <div><label className="lbl" htmlFor="pp-link">Tautan tombol</label><input id="pp-link" className="inp" maxLength={500} placeholder="#/produk" value={p.button_link} onChange={(e) => set({ button_link: e.target.value })} /><p className="hint">Halaman toko (#/produk) atau alamat https://</p></div>
          </div>
          <div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={p.ask_push} onChange={(e) => set({ ask_push: e.target.checked })} /> Pasang tombol Aktifkan notifikasi</label>
            <p className="hint">Browser baru meminta izin setelah pengunjung menekan tombol itu. Di iPhone, notifikasi hanya bisa dipakai bila toko sudah ditambahkan ke Layar Utama, jadi di sana pop-up menampilkan caranya.</p>
          </div>
        </fieldset>
      </div>
      <div className="h-fit lg:sticky lg:top-5">
        <h3 className="lbl">Pratinjau</h3>
        <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {p.image && <img src={media(p.image)} alt="" className="aspect-video w-full object-cover" />}
          <div className="flex flex-col gap-2 p-4">
            <p className="font-semibold break-words">{p.title || "Judul pop-up"}</p>
            {p.body && <p className="text-[13px] break-words whitespace-pre-line text-zinc-600">{p.body}</p>}
            {p.button_label && <span className="mt-1 rounded-[10px] bg-zinc-900 px-3 py-2.5 text-center text-[13px] font-semibold text-white">{p.button_label}</span>}
            {p.ask_push && <span className="rounded-[10px] border border-zinc-300 px-3 py-2.5 text-center text-[13px] font-semibold">Aktifkan notifikasi</span>}
          </div>
        </div>
        <p className="hint">Warna dan huruf di toko mengikuti tampilan tokonya.</p>
      </div>
      <div className="flex flex-wrap items-center gap-3 lg:col-span-2">
        <button className="btn" disabled={pending || !!never}>{pending ? "Menyimpan…" : "Simpan pop-up"}</button>
        <button type="button" className="btn-2" disabled={pending} onClick={onCancel}>Batal</button>
        <Notice msg={msg} />
      </div>
    </form>
  );
}
