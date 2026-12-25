"use client";
import { useId } from "react";
import type { DraftNode } from "@/lib/journey/edit";
import { CONDITIONS, EVENTS, type NodeType } from "@/lib/journey/graph";

type Config = DraftNode["config"];
const UNIT: [string, string][] = [["minute", "Menit"], ["hour", "Jam"], ["day", "Hari"]];
const MODES: [string, string][] = [["for", "Selama waktu tertentu"], ["before_expiry", "Sampai menjelang batas bayar"], ["clock", "Sampai jam tertentu"]];
const VARS = "Bisa memakai {nama}, {order}, {total}, dan {link_bayar}. Isinya diganti otomatis per pelanggan.";

/** Isian satu langkah. Nilai yang belum lengkap tetap disimpan di draf; pemeriksaannya di validate(). */
export function StepForm({ type, config: c, onChange }: { type: NodeType; config: Config; onChange: (c: Config) => void }) {
  const uid = useId();
  const set = (patch: Config) => onChange({ ...c, ...patch });
  const pick = (key: string, label: string, options: [string, string][], onPick = (v: string) => set({ [key]: v })) => (
    <div><label className="lbl" htmlFor={uid + key}>{label}</label><select id={uid + key} className="inp" value={String(c[key] ?? "")} onChange={(e) => onPick(e.target.value)}>{options.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
  );
  const int = (key: string, label: string, min: number, max: number, hint?: string) => (
    <div className="min-w-0 flex-1"><label className="lbl" htmlFor={uid + key}>{label}</label><input id={uid + key} className="inp" type="number" inputMode="numeric" min={min} max={max} value={c[key] === "" ? "" : String(c[key] ?? "")} onChange={(e) => set({ [key]: e.target.value === "" ? "" : Number(e.target.value) })} />{hint && <p className="hint">{hint}</p>}</div>
  );
  const text = (key: string, label: string, max: number, o: { area?: boolean; hint?: string; placeholder?: string } = {}) => {
    const props = { id: uid + key, className: "inp", maxLength: max, placeholder: o.placeholder, value: String(c[key] ?? "") };
    return <div><label className="lbl" htmlFor={uid + key}>{label}</label>{o.area ? <textarea {...props} rows={5} onChange={(e) => set({ [key]: e.target.value })} /> : <input {...props} onChange={(e) => set({ [key]: e.target.value })} />}{o.hint && <p className="hint">{o.hint}</p>}</div>;
  };
  const duration = (label: string) => <div className="flex items-end gap-3">{int("amount", label, 1, 129600)}<div className="min-w-0 flex-1">{pick("unit", "Satuan", UNIT)}</div></div>;
  const condition = (label: string) => <>{pick("condition", label, Object.entries(CONDITIONS))}{c.condition === "total_min" && int("value", "Minimal (Rp)", 0, 1e9)}</>;

  switch (type) {
    case "entry": return <>{pick("event", "Pelanggan masuk saat", Object.entries(EVENTS))}{pick("reentry", "Boleh masuk lagi", [["order", "Ya, sekali untuk tiap order"], ["once", "Tidak, sekali saja seumur hidup"]])}</>;
    case "wait": return (
      <>
        {pick("mode", "Tunggu", MODES, (mode) => onChange(mode === "clock" ? { mode, days: 1, time: "09:00" } : { mode, amount: Number(c.amount) || 1, unit: String(c.unit ?? "hour") }))}
        {c.mode === "clock" ? (
          <>{int("days", "Berapa hari lagi", 0, 90, "0 berarti hari yang sama. Kalau jamnya sudah lewat, dipakai jam itu besok.")}<div><label className="lbl" htmlFor={`${uid}time`}>Jam (WIB)</label><input id={`${uid}time`} className="inp" type="time" value={String(c.time ?? "")} onChange={(e) => set({ time: e.target.value })} /></div></>
        ) : duration(c.mode === "before_expiry" ? "Berapa lama sebelumnya" : "Lama")}
        {c.mode === "before_expiry" && <p className="hint mt-0">Cocok untuk order transfer yang belum dibayar. Kalau waktunya sudah lewat, langkah berikutnya langsung jalan.</p>}
      </>
    );
    case "check": return condition("Cek apakah");
    case "wait_until": return <>{condition("Tunggu sampai")}{duration("Paling lama")}</>;
    case "split": return int("percent", "Bagian A (%)", 1, 99, "Sisanya masuk ke cabang B. Pembagiannya acak dan tetap untuk tiap pelanggan.");
    case "popup": return <>{text("title", "Judul", 80)}{text("body", "Isi", 300, { area: true, hint: VARS })}{text("button", "Tulisan tombol", 30)}{text("link", "Link tombol", 500, { hint: "{link_bayar} membuka halaman pembayaran order itu. Bisa juga /halaman di toko atau alamat https." })}<p className="hint mt-0">Tampil saat pelanggan membuka toko lagi dari browser yang dipakai memesan.</p></>;
    case "cs_task": return <>{text("title", "Judul tugas", 80)}{text("note", "Pesan WhatsApp untuk dikirim CS", 500, { area: true, hint: VARS })}<p className="hint mt-0">Masuk ke halaman Tugas CS. CS membuka WhatsApp dengan pesan yang sudah terisi.</p></>;
    case "webhook": return text("name", "Nama kiriman", 60, { placeholder: "belum_bayar_wa", hint: "Huruf kecil, angka, dan garis bawah. Dipakai di n8n untuk membedakan alur. Alamat n8n diatur di halaman Journey." });
    default: return <p className="text-sm text-zinc-700">Pelanggan yang sampai di sini keluar dari journey.</p>;
  }
}
