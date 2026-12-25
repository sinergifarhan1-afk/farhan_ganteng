"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { deletePopupAction, setPopupsOnAction, togglePopupAction } from "@/app/admin/push-actions";
import type { PopupInput, PopupRow } from "@/lib/push/popup";
import { conditionText, triggerText } from "@/lib/push/rules";
import { PopupForm } from "./popup-form";
import { Notice, useAction } from "./ui";

const EMPTY: PopupInput = {
  name: "", enabled: false, priority: 0, title: "", body: "", image: null, button_label: "", button_link: "", ask_push: false, starts_at: null, ends_at: null,
  trigger_type: "event", trigger_value: 30, event_name: "ViewContent", event_count: 1, event_not: "AddToCart", event_product: "", pages: [], device: "all", visitor: "all", cart: "all", frequency: "session", freq_days: 7, stop_on_click: true,
};
const num = new Intl.NumberFormat("id-ID");
const day = (v: string) => `${v.slice(8, 10)}/${v.slice(5, 7)}/${v.slice(0, 4)} ${v.slice(11, 16)}`;

/** `now` = waktu WIB saat halaman dimuat, format sama dengan jadwal, jadi bisa dibandingkan sebagai teks. */
function status(p: PopupRow, now: string, on: boolean): [string, string] {
  if (!p.enabled) return ["b-mute", "Mati"];
  if (!on) return ["b-warn", "Aktif, tertahan"];
  if (p.ends_at && p.ends_at <= now) return ["b-warn", "Jadwal selesai"];
  if (p.starts_at && p.starts_at > now) return ["b-warn", "Menunggu jadwal"];
  return ["b-ok", "Aktif"];
}

export function PopupManager({ on, rows, products, now }: { on: boolean; rows: PopupRow[]; products: { slug: string; name: string }[]; now: string }) {
  const router = useRouter();
  const { pending, msg, setMsg, exec } = useAction();
  const [edit, setEdit] = useState<{ id: number | null; value: PopupInput } | null>(null);
  const [removing, setRemoving] = useState<number | null>(null);
  const open = (id: number | null, value: PopupInput) => { setMsg(null); setRemoving(null); setEdit({ id, value }); };

  if (edit) {
    return <PopupForm key={edit.id ?? "baru"} id={edit.id} initial={edit.value} products={products} onCancel={() => setEdit(null)} onSaved={(text) => { setEdit(null); setMsg({ ok: true, text }); router.refresh(); }} />;
  }
  return (
    <section className="flex flex-col gap-3" aria-labelledby="pp-list">
      <div className="card flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1 basis-60">
          <h2 className="h2 mb-1">Pop-up di toko: {on ? "Aktif" : "Mati"}</h2>
          <p className="text-[13px] text-zinc-600">{on ? "Pop-up yang berstatus Aktif di daftar bawah muncul sesuai aturannya." : "Semua pop-up sedang mati, apa pun status di daftar. Status masing-masing tetap tersimpan dan berlaku lagi saat diaktifkan."}</p>
        </div>
        <button type="button" className={on ? "btn-2" : "btn"} disabled={pending} onClick={() => exec(() => setPopupsOnAction(!on), () => router.refresh())}>{on ? "Matikan semua pop-up" : "Aktifkan pop-up di toko"}</button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="pp-list" className="h2 mb-0">Daftar pop-up</h2>
        <button type="button" className="btn" onClick={() => open(null, EMPTY)}>Tambah pop-up</button>
      </div>
      <Notice msg={msg} />
      <div className="tblbox">
        <table className="tbl stack">
          <thead><tr><th>Pop-up</th><th>Muncul saat</th><th>Status</th><th className="text-right">Tampil</th><th className="text-right">Klik</th><th className="text-right">Tutup</th><th><span className="sr-only">Aksi</span></th></tr></thead>
          <tbody>
            {rows.map((p) => {
              const [cls, label] = status(p, now, on);
              return (
                <tr key={p.id}>
                  <td data-l="Pop-up"><div className="min-w-0"><div className="font-semibold break-words">{p.name}</div><div className="text-[13px] break-words text-zinc-500">{p.title || "Judul belum diisi"}</div><div className="text-[13px] text-zinc-500">Prioritas {p.priority}</div></div></td>
                  <td data-l="Muncul saat"><div className="min-w-0"><div className="break-words">{triggerText(p, products.find((x) => x.slug === p.event_product)?.name)}</div><div className="text-[13px] break-words text-zinc-500">{conditionText(p)}</div></div></td>
                  <td data-l="Status"><div><span className={`badge ${cls}`}>{label}</span>{(p.starts_at || p.ends_at) && <div className="mt-1 text-[13px] tabular-nums text-zinc-500">{p.starts_at ? day(p.starts_at) : "Sekarang"} sampai {p.ends_at ? day(p.ends_at) : "dimatikan"}</div>}</div></td>
                  <td data-l="Tampil" className="text-right tabular-nums">{num.format(p.shown)}</td>
                  <td data-l="Klik" className="text-right tabular-nums"><span>{num.format(p.clicked)}{p.shown > 0 && <span className="text-zinc-500"> ({num.format(Math.round((p.clicked / p.shown) * 1000) / 10)}%)</span>}</span></td>
                  <td data-l="Tutup" className="text-right tabular-nums">{num.format(p.closed)}</td>
                  <td>
                    {removing === p.id ? (
                      <div className="flex flex-wrap items-center justify-end gap-2" role="alertdialog" aria-label={`Hapus ${p.name}`}>
                        <span className="text-[13px]">Hapus beserta angkanya?</span>
                        <button type="button" className="btn-danger btn-sm" autoFocus disabled={pending} onClick={() => exec(() => deletePopupAction(p.id), () => { setRemoving(null); router.refresh(); })}>Ya, hapus</button>
                        <button type="button" className="btn-2 btn-sm" onClick={() => setRemoving(null)}>Batal</button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap justify-end gap-2">
                        <button type="button" className="btn-2 btn-sm" disabled={pending} aria-label={`${p.enabled ? "Matikan" : "Aktifkan"} ${p.name}`} onClick={() => exec(() => togglePopupAction(p.id, !p.enabled), () => router.refresh())}>{p.enabled ? "Matikan" : "Aktifkan"}</button>
                        <button type="button" className="btn-2 btn-sm" aria-label={`Ubah ${p.name}`} onClick={() => open(p.id, p)}>Ubah</button>
                        <button type="button" className="btn-2 btn-sm" aria-label={`Salin ${p.name}`} onClick={() => open(null, { ...p, name: `${p.name} (salinan)`.slice(0, 60), enabled: false })}>Salin</button>
                        <button type="button" className="btn-2 btn-sm" aria-label={`Hapus ${p.name}`} onClick={() => setRemoving(p.id)}>Hapus</button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
            {!rows.length && <tr><td colSpan={7} className="empty">Belum ada pop-up, jadi toko tidak menampilkan apa pun. Tekan Tambah pop-up untuk membuat yang pertama.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="hint">Mati atau aktif langsung berlaku untuk pengunjung yang membuka toko. Pop-up yang sudah tampil di layar orang hilang paling lama sekitar 1 menit. Paling banyak satu pop-up tampil pada satu waktu. Bila beberapa memenuhi syarat bersamaan, prioritas terbesar yang muncul, dan pop-up berikutnya menunggu 20 detik. Tampil, klik, dan tutup juga tercatat di Perilaku Pengunjung, dan tidak dikirim ke Meta atau TikTok.</p>
    </section>
  );
}
