"use client";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { liveChatAction, liveFlashAction, pinLiveAction, saveLiveSessionAction } from "@/app/admin/actions";
import type { LiveFlashInfo } from "@/lib/admin/live";
import { Notice, useAction } from "./ui";

type P = { id: number; name: string; price: number; stock: number | null; live: boolean; live_order: number; image: string };
type Msg = { id: number; name: string; text: string; host: boolean; time: string };

const rupiah = (n: number) => "Rp" + Number(n).toLocaleString("id-ID");

export function ChatPanel() {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [viewers, setViewers] = useState(0);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [, start] = useTransition();
  const call = (input: Parameters<typeof liveChatAction>[0]) => start(async () => {
    const r = await liveChatAction(input);
    if (r.ok && r.data) { setMsgs(r.data.messages); setViewers(r.data.viewers); setErr(""); } else if (!r.ok) setErr(r.error);
  });
  useEffect(() => {
    call({ op: "list" });
    const t = setInterval(() => { if (!document.hidden) call({ op: "list" }); }, 4000);
    return () => clearInterval(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section className="card mb-6 max-w-3xl">
      <h2 className="mb-3 font-semibold">Komentar Live <span className="text-sm font-normal text-zinc-500">· {viewers} penonton di website</span></h2>
      <form className="mb-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { call({ op: "reply", text }); setText(""); } }}>
        <label className="sr-only" htmlFor="host-reply">Balas sebagai Host</label>
        <input id="host-reply" className="inp" maxLength={200} placeholder="Balas sebagai Host…" value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn">Kirim</button>
        <button type="button" className="btn-2" onClick={() => { if (confirm("Kosongkan semua komentar live?")) call({ op: "clear" }); }}>Kosongkan</button>
      </form>
      {err && <p role="alert" className="mb-2 text-sm text-red-700">{err}</p>}
      <ul className="max-h-[420px] overflow-auto border-t border-zinc-100">
        {msgs.map((m) => (
          <li key={m.id} className="flex items-start gap-2 border-b border-zinc-50 py-2 text-sm">
            <span className="w-10 shrink-0 text-xs text-zinc-500">{m.time}</span>
            <span className="flex-1"><strong className={m.host ? "text-brand" : ""}>{m.name}</strong> {m.text}</span>
            {!m.host && <button type="button" className="text-xs text-red-700 underline" onClick={() => { if (confirm("Blokir orang ini dari komentar live?")) call({ op: "block", id: m.id }); }}>Blokir</button>}
            <button type="button" className="text-xs text-zinc-600 underline" onClick={() => call({ op: "delete", id: m.id })}>Hapus</button>
          </li>
        ))}
        {!msgs.length && <li className="py-3 text-sm text-zinc-500">Belum ada komentar.</li>}
      </ul>
      <p className="mt-2 text-xs text-zinc-500">Diperbarui otomatis tiap 4 detik. <strong>Blokir</strong> menghapus semua komentar orang itu dan mencegahnya berkomentar lagi.</p>
    </section>
  );
}


const DURATIONS = [15, 30, 60, 120];
const leftText = (end: string | null, now: number) => {
  if (!end) return "";
  const s = Math.max(0, Math.floor((new Date(end).getTime() - now) / 1000));
  const z = (n: number) => String(n).padStart(2, "0");
  return `${z(Math.floor(s / 3600))}:${z(Math.floor((s % 3600) / 60))}:${z(s % 60)}`;
};

/** Flash sale untuk produk yang sedang di-pin: tampil di kartu kiri atas & keranjang Live dengan hitung mundur. */
export function LiveFlashCard({ flash }: { flash: LiveFlashInfo | null }) {
  const router = useRouter();
  const act = useAction();
  const [price, setPrice] = useState(flash?.flash_price || "");
  const [minutes, setMinutes] = useState(30);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  if (!flash) {
    return <section className="card mb-6 max-w-3xl text-sm text-zinc-600"><h2 className="mb-1 font-semibold text-zinc-900">Flash Sale Live</h2>Pin produk dulu (klik <strong>Tampilkan</strong> di tabel di bawah). Flash sale berlaku untuk produk yang sedang di-pin.</section>;
  }
  const on = flash.flash_price > 0 && !!flash.flash_end && new Date(flash.flash_end).getTime() > now;
  return (
    <section className="card mb-6 max-w-3xl">
      <h2 className="mb-1 font-semibold">Flash Sale Live</h2>
      <p className="mb-3 text-sm text-zinc-600">Untuk produk yang sedang di-pin: <strong>{flash.name}</strong> (harga normal {rupiah(flash.price)}). Harga flash sale dan hitung mundurnya tampil di kartu produk kiri atas dan di keranjang Live, serta berlaku saat checkout sampai waktu habis.</p>
      {on && (
        <p className="mb-3 rounded-lg bg-orange-50 p-2 text-sm text-orange-800">
          Sedang berjalan: <strong>{rupiah(flash.flash_price)}</strong>, sisa <strong className="tabular-nums">{leftText(flash.flash_end, now)}</strong>
        </p>
      )}
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm"><span className="lbl">Harga flash sale (Rp)</span>
          <input type="number" min={1} className="inp w-40" value={price} onChange={(e) => setPrice(e.target.value === "" ? "" : Math.max(0, Number(e.target.value)))} /></label>
        <fieldset className="text-sm"><legend className="lbl">Durasi</legend>
          <div className="flex gap-1">{DURATIONS.map((m) => (
            <button key={m} type="button" aria-pressed={minutes === m} className={minutes === m ? "btn px-3 py-1.5" : "btn-2 px-3 py-1.5"} onClick={() => setMinutes(m)}>{m < 60 ? `${m} mnt` : `${m / 60} jam`}</button>
          ))}
            <input type="number" min={1} max={10080} aria-label="Durasi lain (menit)" className="inp w-24" value={minutes} onChange={(e) => setMinutes(Math.max(1, Number(e.target.value) || 1))} />
          </div></fieldset>
        <button type="button" className="btn" disabled={act.pending || !price} onClick={() => act.exec(() => liveFlashAction(Number(price), minutes), () => router.refresh())}>{on ? "Perbarui" : "Mulai Flash Sale"}</button>
        {on && <button type="button" className="btn-2" disabled={act.pending} onClick={() => act.exec(() => liveFlashAction(0, 0), () => { setPrice(""); router.refresh(); })}>Hentikan</button>}
      </div>
      <div className="mt-2"><Notice msg={act.msg} /></div>
    </section>
  );
}

export function LiveSession({ products, pin: pin0, chatOn, flash }: { products: P[]; pin: number; chatOn: boolean; flash: LiveFlashInfo | null }) {
  const [rows, setRows] = useState(products.map((p) => ({ ...p })));
  const [pin, setPin] = useState(pin0);
  const [q, setQ] = useState("");
  const [only, setOnly] = useState(false);
  const router = useRouter();
  const save = useAction();
  const pinA = useAction();
  const shown = useMemo(() => rows.filter((r) => (!q || r.name.toLowerCase().includes(q.toLowerCase())) && (!only || r.live)), [rows, q, only]);
  const savedLive = new Set(products.filter((p) => p.live).map((p) => p.id));
  const set = (id: number, patch: Partial<P>) => setRows((x) => x.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  return (
    <div>
      {chatOn ? <ChatPanel /> : (
        <p className="card mb-6 max-w-3xl text-sm text-zinc-600">Komentar website belum aktif. Aktifkan di <strong>Pengaturan Toko → Live & Membership → Komentar di layar live</strong>.</p>
      )}
      <LiveFlashCard key={`${flash?.id ?? 0}-${flash?.flash_end ?? ""}`} flash={flash} />
      <h2 className="mb-2 text-lg font-semibold">Produk Live</h2>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <input className="inp max-w-xs" placeholder="Cari produk…" aria-label="Cari produk" value={q} onChange={(e) => setQ(e.target.value)} />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={only} onChange={(e) => setOnly(e.target.checked)} /> Hanya yang dicentang ({rows.filter((r) => r.live).length})</label>
      </div>
      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-zinc-50 text-left text-zinc-600">
            <tr><th className="p-3">Live</th><th className="p-3">Urutan</th><th className="p-3">Produk</th><th className="p-3">Harga</th><th className="p-3">Stok</th><th className="p-3">Sedang ditampilkan</th></tr>
          </thead>
          <tbody>
            <tr className="border-t border-zinc-100"><td /><td /><td className="p-3 italic text-zinc-500">Tidak ada produk yang ditampilkan</td><td /><td />
              <td className="p-3"><label className="flex items-center gap-1"><input type="radio" name="pin" checked={pin === 0} onChange={() => setPin(0)} /> Tidak ada</label></td></tr>
            {shown.map((r) => (
              <tr key={r.id} className="border-t border-zinc-100">
                <td className="p-3"><input type="checkbox" aria-label={`Tampil di Live: ${r.name}`} checked={r.live} onChange={(e) => set(r.id, { live: e.target.checked })} /></td>
                <td className="p-3"><input type="number" min={0} className="inp w-20" aria-label={`Urutan ${r.name}`} value={r.live_order || ""} onChange={(e) => set(r.id, { live_order: Math.max(0, Number(e.target.value) || 0) })} /></td>
                <td className="p-3"><div className="flex items-center gap-2">{r.image && /* eslint-disable-next-line @next/next/no-img-element */ <img src={r.image} alt="" className="h-9 w-9 rounded object-cover" />}{r.name}</div></td>
                <td className="p-3 whitespace-nowrap">{r.price ? rupiah(r.price) : "–"}</td>
                <td className="p-3">{r.stock === null ? "–" : r.stock}</td>
                <td className="p-3 whitespace-nowrap">
                  <label className="mr-2 inline-flex items-center gap-1"><input type="radio" name="pin" checked={pin === r.id} onChange={() => setPin(r.id)} /> Pin</label>
                  <button type="button" className="btn-2 px-2 py-1 text-xs" disabled={!savedLive.has(r.id) || pinA.pending} title={savedLive.has(r.id) ? "" : "Centang Live dan simpan dulu"}
                    onClick={() => pinA.exec(() => pinLiveAction(r.id), () => { setPin(r.id); router.refresh(); })}>Tampilkan</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex items-center gap-3">
        <button type="button" className="btn" disabled={save.pending}
          onClick={() => save.exec(() => saveLiveSessionAction(rows.map((r) => ({ id: r.id, on: r.live, order: r.live_order })), pin), () => router.refresh())}>
          {save.pending ? "Menyimpan…" : "Simpan Sesi Live"}
        </button>
        <div className="flex-1"><Notice msg={save.msg ?? pinA.msg} /></div>
      </div>
    </div>
  );
}
