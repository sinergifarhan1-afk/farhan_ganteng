"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createPushAction, sendPushBatchAction, testPushAction } from "@/app/admin/push-actions";
import type { MessageInput, MessageRow } from "@/lib/push/send";
import { ImageUpload, Notice, Thumb } from "./ui";

const EMPTY: MessageInput = { title: "", body: "", url: "", image: null };
const when = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

/** Langganan browser admin untuk kiriman tes; izin diminta browser saat tombol ditekan. */
async function ownSubscription(publicKey: string): Promise<PushSubscriptionJSON> {
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) throw new Error("Browser ini tidak mendukung notifikasi. Coba dengan Chrome atau Edge di laptop.");
  if ((await Notification.requestPermission()) !== "granted") throw new Error("Izin notifikasi ditolak. Izinkan lewat ikon di sebelah alamat situs, lalu coba lagi.");
  await navigator.serviceWorker.register("/sw.js");
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: publicKey }));
  return sub.toJSON();
}

export function PushPanel({ stats, messages, publicKey, askPush }: { stats: { total: number; week: number }; messages: MessageRow[]; publicKey: string; askPush: boolean }) {
  const router = useRouter();
  const [m, setM] = useState(EMPTY);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const set = (v: Partial<MessageInput>) => { setM((x) => ({ ...x, ...v })); setConfirming(false); };

  async function work(label: string, fn: () => Promise<string>) {
    setBusy(label); setMsg(null); setConfirming(false);
    try { setMsg({ ok: true, text: await fn() }); }
    catch (e) { setMsg({ ok: false, text: e instanceof Error ? e.message : "Terjadi kesalahan. Coba lagi." }); }
    setBusy("");
    router.refresh();
  }

  /** Kirim bertahap sampai selesai. Bila terputus, tombol Lanjutkan di riwayat meneruskan sisanya. */
  async function drain(first: MessageRow): Promise<string> {
    let r = first;
    while (!r.finished_at) {
      const done = r.sent + r.failed + r.removed;
      setBusy(`Mengirim ${done} dari ${r.total}…`);
      const x = await sendPushBatchAction(r.id);
      if (!x.ok) throw new Error(`${x.error} Tekan Lanjutkan di riwayat untuk meneruskan.`);
      r = x.data!;
      // Tidak ada kemajuan: kelompok ini sedang dikirim tab lain. Beri jeda sebelum mengecek lagi.
      if (!r.finished_at && r.sent + r.failed + r.removed === done) await new Promise((ok) => setTimeout(ok, 1500));
    }
    return `Selesai. ${r.sent} terkirim, ${r.failed} gagal, ${r.removed} langganan sudah tidak aktif dan dihapus.`;
  }

  const send = () => work("Menyiapkan…", async () => {
    const r = await createPushAction(m);
    if (!r.ok) throw new Error(r.error);
    const text = await drain(r.data!);
    setM(EMPTY);
    return text;
  });
  const test = () => work("Mengirim tes…", async () => {
    const r = await testPushAction(m, await ownSubscription(publicKey));
    if (!r.ok) throw new Error(r.error);
    return r.message!;
  });
  const ready = !!m.title.trim() && !!m.body.trim();

  return (
    <>
      <form className="card flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); setMsg(null); setConfirming(true); }}>
        <div>
          <h2 className="h2 mb-1">Kirim notifikasi</h2>
          <p className="text-[13px] text-zinc-600"><b className="tabular-nums">{stats.total}</b> pelanggan notifikasi, <b className="tabular-nums">{stats.week}</b> baru dalam 7 hari terakhir.</p>
          {!stats.total && <p className="hint">{askPush ? "Pelanggan bertambah setiap ada pengunjung yang menekan Aktifkan notifikasi di pop-up." : "Belum ada yang bisa dikirimi. Aktifkan pop-up yang memasang tombol Aktifkan notifikasi supaya pengunjung bisa mendaftar."}</p>}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div><label className="lbl" htmlFor="ps-title">Judul</label><input id="ps-title" className="inp" required maxLength={60} value={m.title} onChange={(e) => set({ title: e.target.value })} /></div>
          <div><label className="lbl" htmlFor="ps-url">Tautan saat ditekan</label><input id="ps-url" className="inp" maxLength={500} placeholder="#/produk" value={m.url} onChange={(e) => set({ url: e.target.value })} /><p className="hint">Kosong berarti membuka beranda toko.</p></div>
        </div>
        <div><label className="lbl" htmlFor="ps-body">Teks</label><textarea id="ps-body" className="inp" rows={2} required maxLength={160} value={m.body} onChange={(e) => set({ body: e.target.value })} /><p className="hint">{m.body.length} dari 160 karakter. Jangan tulis data pribadi pembeli, semua pelanggan menerima teks yang sama.</p></div>
        <div className="flex items-end gap-3">
          {m.image && <Thumb path={m.image} onRemove={() => set({ image: null })} />}
          <ImageUpload folder="popup" label={m.image ? "Ganti gambar" : "Tambah gambar (boleh kosong)"} onUploaded={(image) => set({ image })} />
        </div>
        {confirming ? (
          <div role="alertdialog" aria-label="Konfirmasi kirim" className="flex flex-wrap items-center gap-3 rounded-[10px] border border-zinc-300 bg-zinc-50 p-3">
            <p className="min-w-0 flex-1 basis-60 text-[13px]">Kirim &quot;{m.title}&quot; ke <b>{stats.total}</b> pelanggan? Notifikasi yang sudah terkirim tidak bisa ditarik.</p>
            <button type="button" className="btn" autoFocus onClick={send}>Ya, kirim</button>
            <button type="button" className="btn-2" onClick={() => setConfirming(false)}>Batal</button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <button className="btn" disabled={!!busy || !stats.total}>{busy || `Kirim ke ${stats.total} pelanggan`}</button>
            <button type="button" className="btn-2" disabled={!!busy || !ready} onClick={test}>Tes ke browser ini</button>
          </div>
        )}
        <Notice msg={msg} />
      </form>
      <section className="flex flex-col gap-3" aria-labelledby="ps-history">
        <h2 id="ps-history" className="h2 mb-0">Riwayat kiriman</h2>
        <div className="tblbox">
          <table className="tbl stack">
            <thead><tr><th>Waktu</th><th>Isi</th><th className="text-right">Terkirim</th><th className="text-right">Gagal</th><th>Status</th><th>Pengirim</th></tr></thead>
            <tbody>
              {messages.map((r) => (
                <tr key={r.id}>
                  <td data-l="Waktu" className="whitespace-nowrap tabular-nums">{when.format(new Date(r.created_at))}</td>
                  <td data-l="Isi"><div className="min-w-0"><div className="font-semibold break-words">{r.title}</div><div className="text-[13px] break-words text-zinc-500">{r.body}</div></div></td>
                  <td data-l="Terkirim" className="text-right tabular-nums">{r.sent} dari {r.total}</td>
                  <td data-l="Gagal" className="text-right tabular-nums">{r.failed + r.removed}</td>
                  <td data-l="Status">{r.finished_at ? <span className="badge b-ok">Selesai</span> : <button type="button" className="btn-2 btn-sm" disabled={!!busy} onClick={() => work("Mengirim…", () => drain(r))}>Lanjutkan</button>}</td>
                  <td data-l="Pengirim" className="break-all text-zinc-500">{r.sent_by}</td>
                </tr>
              ))}
              {!messages.length && <tr><td colSpan={6} className="empty">Belum ada notifikasi yang dikirim. Kiriman pertama akan tercatat di sini.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
