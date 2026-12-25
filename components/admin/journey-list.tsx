"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createJourneyAction, deleteJourneyAction, saveControlsAction, scheduleSqlAction, setEntryAction, setSendingAction, stopJourneyAction } from "@/app/admin/journey-actions";
import type { Controls, JourneyRow } from "@/lib/journey/store";
import { Notice, useAction } from "./ui";

type Row = Omit<JourneyRow, "draft" | "settings">;
const num = new Intl.NumberFormat("id-ID");
const HOURS = Array.from({ length: 24 }, (_, h) => h);

function status(r: Row, on: boolean): [string, string] {
  if (!r.live_version) return ["b-mute", "Draf"];
  if (!r.entry_open) return ["b-mute", r.active ? "Pintu masuk tertutup" : "Berhenti"];
  return on ? ["b-ok", "Tayang"] : ["b-warn", "Tayang, kiriman tertahan"];
}

export function JourneyList({ rows, controls, popupsOn, late, lastRun }: { rows: Row[]; controls: Controls; popupsOn: boolean; late: boolean; lastRun: string | null }) {
  const router = useRouter();
  const { pending, msg, exec } = useAction();
  const [name, setName] = useState<string | null>(null);
  const [from, setFrom] = useState<"unpaid" | "blank">("unpaid");
  const [ask, setAsk] = useState<{ id: number; what: "stop" | "delete" } | null>(null);
  const on = controls.sending_on;
  const refresh = () => { setAsk(null); router.refresh(); };
  return (
    <>
      <section className="card flex flex-wrap items-center justify-between gap-3" aria-labelledby="jr-on">
        <div className="min-w-0 flex-1 basis-60">
          <h2 id="jr-on" className="h2 mb-1">Kiriman journey: {on ? "Aktif" : "Mati"}</h2>
          <p className="text-[13px] text-zinc-600">{on ? "Journey yang tayang mengirim pesan sesuai alurnya." : "Tidak ada pesan yang dikirim dari journey mana pun. Posisi pelanggan tetap tersimpan."}</p>
          {on && late && <p className="mt-2 text-[13px] text-amber-800">{lastRun ? `Penjadwal terakhir jalan ${lastRun}, jadi waktu tunggu sedang tidak bergerak.` : "Penjadwal belum pernah jalan, jadi waktu tunggu belum bergerak."} Pasang atau cek lewat Penjadwal di bawah.</p>}
          {on && !popupsOn && <p className="mt-2 text-[13px] text-amber-800">Pop-up di toko sedang dimatikan lewat halaman Pop-up dan Notifikasi, jadi langkah Pop-up tidak akan terlihat pelanggan.</p>}
        </div>
        <button type="button" className={on ? "btn-2" : "btn"} disabled={pending} onClick={() => exec(() => setSendingAction(!on), refresh)}>{on ? "Hentikan semua kiriman" : "Aktifkan kiriman"}</button>
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="jr-list">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="jr-list" className="h2 mb-0">Daftar journey</h2>
          {name === null && <button type="button" className="btn" onClick={() => setName("")}>Buat journey</button>}
        </div>
        {name !== null && (
          <form className="card flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); exec(() => createJourneyAction(name, from), (id) => router.push(`/admin/journey/${id}`)); }}>
            <div className="min-w-0 flex-1 basis-56"><label className="lbl" htmlFor="jr-name">Nama journey</label><input id="jr-name" className="inp" autoFocus required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} /></div>
            <div className="min-w-0 basis-56"><label className="lbl" htmlFor="jr-from">Mulai dari</label><select id="jr-from" className="inp" value={from} onChange={(e) => setFrom(e.target.value as typeof from)}><option value="unpaid">Contoh: order belum dibayar</option><option value="blank">Alur kosong</option></select></div>
            <button className="btn" disabled={pending}>Buat</button>
            <button type="button" className="btn-2" onClick={() => setName(null)}>Batal</button>
          </form>
        )}
        <Notice msg={msg} />
        <div className="tblbox">
          <table className="tbl stack">
            <thead><tr><th>Journey</th><th>Status</th><th className="text-right">Sedang berjalan</th><th className="text-right">Sampai akhir</th><th className="text-right">Keluar lebih awal</th><th><span className="sr-only">Aksi</span></th></tr></thead>
            <tbody>
              {rows.map((r) => {
                const [cls, label] = status(r, on);
                return (
                  <tr key={r.id}>
                    <td data-l="Journey"><div className="min-w-0"><Link className="font-semibold break-words underline-offset-2 hover:underline" href={`/admin/journey/${r.id}`}>{r.name}</Link><div className="text-[13px] text-zinc-600">{r.live_version ? `Versi ${r.live_version}${r.changed ? ", ada perubahan yang belum tayang" : ""}` : "Belum pernah tayang"}</div></div></td>
                    <td data-l="Status"><span className={`badge ${cls}`}>{label}</span></td>
                    <td data-l="Sedang berjalan" className="text-right tabular-nums">{num.format(r.active)}</td>
                    <td data-l="Sampai akhir" className="text-right tabular-nums">{num.format(r.done)}</td>
                    <td data-l="Keluar lebih awal" className="text-right tabular-nums">{num.format(r.exited)}</td>
                    <td>
                      {ask?.id === r.id ? (
                        <div className="flex flex-wrap items-center justify-end gap-2" role="alertdialog" aria-label={r.name}>
                          <span className="text-[13px]">{ask.what === "stop" ? `Keluarkan ${num.format(r.active)} pelanggan dan batalkan pesannya?` : "Hapus journey ini?"}</span>
                          <button type="button" className="btn-danger btn-sm" autoFocus disabled={pending} onClick={() => exec<unknown>(() => (ask.what === "stop" ? stopJourneyAction(r.id) : deleteJourneyAction(r.id)), refresh)}>{ask.what === "stop" ? "Ya, hentikan" : "Ya, hapus"}</button>
                          <button type="button" className="btn-2 btn-sm" onClick={() => setAsk(null)}>Batal</button>
                        </div>
                      ) : (
                        <div className="flex flex-wrap justify-end gap-2">
                          <Link className="btn-2 btn-sm" href={`/admin/journey/${r.id}`} aria-label={`Buka alur ${r.name}`}>Buka alur</Link>
                          {r.live_version && <button type="button" className="btn-2 btn-sm" disabled={pending} onClick={() => exec(() => setEntryAction(r.id, !r.entry_open), refresh)}>{r.entry_open ? "Tutup pintu masuk" : "Buka pintu masuk"}</button>}
                          {r.live_version && (r.entry_open || r.active > 0) && <button type="button" className="btn-2 btn-sm" onClick={() => setAsk({ id: r.id, what: "stop" })}>Hentikan</button>}
                          {!r.live_version && <button type="button" className="btn-2 btn-sm" onClick={() => setAsk({ id: r.id, what: "delete" })}>Hapus</button>}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
              {!rows.length && <tr><td colSpan={6} className="empty">Belum ada journey. Tekan Buat journey, lalu mulai dari contoh order belum dibayar dan sesuaikan waktunya.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
      <Settings controls={controls} lastRun={lastRun} late={late} />
    </>
  );
}

function Settings({ controls, lastRun, late }: { controls: Controls; lastRun: string | null; late: boolean }) {
  const router = useRouter();
  const { pending, msg, exec } = useAction();
  const sqlAction = useAction();
  const [v, setV] = useState({ quiet_from: controls.quiet_from, quiet_to: controls.quiet_to, daily_cap: controls.daily_cap, webhook_url: controls.webhook_url, webhook_secret: "" });
  const [sql, setSql] = useState("");
  return (
    <section className="grid gap-5 lg:grid-cols-2">
      <form className="card flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); exec(() => saveControlsAction(v), () => { setV((x) => ({ ...x, webhook_secret: "" })); router.refresh(); }); }}>
        <h2 className="h2 mb-0">Aturan kirim</h2>
        <div className="flex flex-wrap gap-3">
          {(["quiet_from", "quiet_to"] as const).map((k) => (
            <div key={k} className="min-w-0 flex-1 basis-32"><label className="lbl" htmlFor={k}>{k === "quiet_from" ? "Jam tenang mulai" : "Jam tenang selesai"}</label>
              <select id={k} className="inp" value={v[k]} onChange={(e) => setV({ ...v, [k]: Number(e.target.value) })}>{HOURS.map((h) => <option key={h} value={h}>{String(h).padStart(2, "0")}.00 WIB</option>)}</select></div>
          ))}
          <div className="min-w-0 flex-1 basis-32"><label className="lbl" htmlFor="cap">Pesan per orang per hari</label><input id="cap" className="inp" type="number" min={1} max={20} required value={v.daily_cap || ""} onChange={(e) => setV({ ...v, daily_cap: Number(e.target.value) })} /></div>
        </div>
        <p className="hint mt-0">Jam mulai dan selesai yang sama berarti tanpa jam tenang.</p>
        <div><label className="lbl" htmlFor="hook">Alamat webhook n8n</label><input id="hook" className="inp" type="url" placeholder="https://" value={v.webhook_url} onChange={(e) => setV({ ...v, webhook_url: e.target.value })} /><p className="hint">Dipakai langkah Kirim ke n8n. Yang dikirim: nama, nomor HP, kode order, total, dan link pembayaran.</p></div>
        <div><label className="lbl" htmlFor="hooks">Rahasia webhook</label><input id="hooks" className="inp" type="password" autoComplete="new-password" maxLength={200} value={v.webhook_secret} onChange={(e) => setV({ ...v, webhook_secret: e.target.value })} /><p className="hint">{controls.has_secret ? "Sudah tersimpan. Kosongkan kalau tidak diganti." : "Belum diisi."}</p></div>
        <Notice msg={msg} />
        <button className="btn-2 self-start" disabled={pending}>Simpan aturan</button>
      </form>
      <div className="card flex flex-col gap-3">
        <h2 className="h2 mb-0">Penjadwal</h2>
        <p className="text-sm text-zinc-700">{lastRun ? `Terakhir jalan ${lastRun}.${late ? " Seharusnya setiap menit, jadi perlu dicek." : ""}` : "Belum pernah jalan."}</p>
        <p className="text-[13px] text-zinc-600">Penjadwal memeriksa journey setiap menit. Cukup dipasang sekali: buka Supabase, masuk SQL Editor, tempel perintahnya, lalu tekan Run. Perintah ini berisi rahasia, jadi jangan dibagikan di chat.</p>
        {sql ? (
          <>
            <textarea aria-label="Perintah SQL penjadwal" className="inp font-mono text-xs" rows={11} readOnly value={sql} onFocus={(e) => e.target.select()} />
            <button type="button" className="btn-2 self-start" onClick={() => navigator.clipboard.writeText(sql).then(() => sqlAction.setMsg({ ok: true, text: "Perintah disalin." }), () => sqlAction.setMsg({ ok: false, text: "Browser menolak menyalin. Klik kotak di atas lalu salin sendiri." }))}>Salin perintah</button>
          </>
        ) : <button type="button" className="btn-2 self-start" disabled={sqlAction.pending} onClick={() => sqlAction.exec(scheduleSqlAction, (s) => setSql(s ?? ""))}>Tampilkan perintah</button>}
        {sqlAction.msg && <Notice msg={sqlAction.msg.text === sql ? null : sqlAction.msg} />}
      </div>
    </section>
  );
}
