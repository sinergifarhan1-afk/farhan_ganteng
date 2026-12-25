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
    <section className="card">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2"><h2 className="h2 mb-0">Komentar Live</h2><span className="text-[13px] text-zinc-500 tabular-nums">{viewers} penonton di website</span></div>
      <form className="mb-4 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { call({ op: "reply", text }); setText(""); } }}>
        <label className="sr-only" htmlFor="host-reply">Balas sebagai Host</label>
        <input id="host-reply" className="inp min-w-0 flex-[1_1_220px]" maxLength={200} placeholder="Balas sebagai Host" value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn">Kirim</button>
        <button type="button" className="btn-2" onClick={() => { if (confirm("Kosongkan semua komentar live?")) call({ op: "clear" }); }}>Kosongkan</button>
      </form>
      {err && <p role="alert" className="mb-2 text-sm text-red-700">{err}</p>}
      <ul className="max-h-[420px] overflow-auto border-t border-zinc-200">
        {msgs.map((m) => (
          <li key={m.id} className="flex items-center gap-3 border-b border-zinc-200 py-2 text-sm">
            <span className="w-10 shrink-0 text-xs text-zinc-500 tabular-nums">{m.time}</span>
            <span className="min-w-0 flex-1 break-words"><strong className={m.host ? "text-accent" : ""}>{m.name}</strong> {m.text}</span>
            {!m.host && <button type="button" className="btn-danger btn-sm" aria-label={`Blokir ${m.name}`} onClick={() => { if (confirm("Blokir orang ini dari komentar live?")) call({ op: "block", id: m.id }); }}>Blokir</button>}
            <button type="button" className="btn-2 btn-sm" aria-label={`Hapus komentar ${m.name}`} onClick={() => call({ op: "delete", id: m.id })}>Hapus</button>
          </li>
        ))}
        {!msgs.length && <li className="py-3 text-sm text-zinc-500">Belum ada komentar. Komentar penonton muncul di sini saat siaran berjalan.</li>}
      </ul>
      <p className="hint">Diperbarui otomatis tiap 4 detik. <strong>Blokir</strong> menghapus semua komentar orang itu dan mencegahnya berkomentar lagi.</p>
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
    return <section className="card text-[13px] text-zinc-600"><h2 className="h2 mb-1 text-zinc-900">Flash Sale Live</h2>Pin produk dulu (klik <strong>Tampilkan</strong> di tabel Produk Live). Flash sale berlaku untuk produk yang sedang di-pin.</section>;
  }
  const on = flash.flash_price > 0 && !!flash.flash_end && new Date(flash.flash_end).getTime() > now;
  return (
    <section className="card">
      <h2 className="h2 mb-1">Flash Sale Live</h2>
      <p className="mb-4 max-w-[80ch] text-[13px] text-zinc-600">Untuk produk yang sedang di-pin: <strong>{flash.name}</strong> (harga normal {rupiah(flash.price)}). Harga flash sale dan hitung mundurnya tampil di kartu produk kiri atas dan di keranjang Live, serta berlaku saat checkout sampai waktu habis.</p>
      {on && (
        <p className="mb-3 rounded-[10px] bg-amber-50 px-3 py-2 text-[13px] text-amber-800">
          Sedang berjalan: <strong>{rupiah(flash.flash_price)}</strong>, sisa <strong className="tabular-nums">{leftText(flash.flash_end, now)}</strong>
        </p>
      )}
      <div className="flex flex-wrap items-end gap-3">
        <label><span className="lbl">Harga flash sale (Rp)</span>
          <input type="number" min={1} className="inp w-40" value={price} onChange={(e) => setPrice(e.target.value === "" ? "" : Math.max(0, Number(e.target.value)))} /></label>
        <fieldset className="min-w-0"><legend className="lbl">Durasi</legend>
          <div className="flex flex-wrap gap-2"><div className="seg">{DURATIONS.map((m) => (
            <button key={m} type="button" aria-pressed={minutes === m} onClick={() => setMinutes(m)}>{m < 60 ? `${m} mnt` : `${m / 60} jam`}</button>
          ))}</div>
            <input type="number" min={1} max={10080} aria-label="Durasi lain (menit)" className="inp w-24" value={minutes} onChange={(e) => setMinutes(Math.max(1, Number(e.target.value) || 1))} />
          </div></fieldset>
        <button type="button" className="btn" disabled={act.pending || !price} onClick={() => act.exec(() => liveFlashAction(Number(price), minutes), () => router.refresh())}>{on ? "Perbarui" : "Mulai flash sale"}</button>
        {on && <button type="button" className="btn-2" disabled={act.pending} onClick={() => act.exec(() => liveFlashAction(0, 0), () => { setPrice(""); router.refresh(); })}>Hentikan</button>}
      </div>
      <div className="mt-3"><Notice msg={act.msg} /></div>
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
    <>
      <section className="space-y-3" aria-labelledby="produk-live">
        <h2 id="produk-live" className="h2 mb-0">Produk Live</h2>
        <div className="flex flex-wrap items-center gap-3">
          <input type="search" className="inp md:max-w-xs" placeholder="Cari nama produk" aria-label="Cari produk" value={q} onChange={(e) => setQ(e.target.value)} />
          <label className="flex min-h-10 items-center gap-2 text-[13px]"><input type="checkbox" checked={only} onChange={(e) => setOnly(e.target.checked)} /> Hanya yang dicentang ({rows.filter((r) => r.live).length})</label>
        </div>
        <div className="tblbox">
          <table className="tbl stack">
            <thead><tr><th>Produk</th><th>Di keranjang Live</th><th>Urutan</th><th className="text-right">Harga</th><th className="text-right">Stok</th><th>Tampil di layar</th></tr></thead>
            <tbody>
              <tr>
                <td colSpan={5} className="text-zinc-500">Tidak ada produk yang ditampilkan</td>
                <td data-l="Tampil di layar"><label className="flex items-center gap-2"><input type="radio" name="pin" checked={pin === 0} onChange={() => setPin(0)} /> Tidak ada</label></td>
              </tr>
              {shown.map((r) => (
                <tr key={r.id} className={pin === r.id ? "bg-accent-soft" : undefined}>
                  <td><div className="flex max-w-md items-center gap-3">{r.image && /* eslint-disable-next-line @next/next/no-img-element */ <img src={r.image} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover" />}<span className="line-clamp-2 font-semibold">{r.name}</span></div></td>
                  <td data-l="Di keranjang Live"><input type="checkbox" aria-label={`Tampil di Live: ${r.name}`} checked={r.live} onChange={(e) => set(r.id, { live: e.target.checked })} /></td>
                  <td data-l="Urutan"><input type="number" min={0} className="inp w-20" aria-label={`Urutan ${r.name}`} value={r.live_order || ""} onChange={(e) => set(r.id, { live_order: Math.max(0, Number(e.target.value) || 0) })} /></td>
                  <td data-l="Harga" className="text-right whitespace-nowrap tabular-nums">{r.price ? rupiah(r.price) : "-"}</td>
                  <td data-l="Stok" className="text-right tabular-nums">{r.stock === null ? "-" : r.stock === 0 ? <span className="font-semibold text-red-700">Habis</span> : r.stock}</td>
                  <td data-l="Tampil di layar">
                    <div className="flex items-center gap-3 whitespace-nowrap">
                      <label className="flex items-center gap-2"><input type="radio" name="pin" aria-label={`Pin ${r.name}`} checked={pin === r.id} onChange={() => setPin(r.id)} /> Pin</label>
                      {savedLive.has(r.id)
                        ? <button type="button" className="btn-2 btn-sm" aria-label={`Tampilkan ${r.name}`} disabled={pinA.pending}
                            onClick={() => pinA.exec(() => pinLiveAction(r.id), () => { setPin(r.id); router.refresh(); })}>Tampilkan</button>
                        : <span className="text-xs text-zinc-500">Centang dan simpan dulu</span>}
                    </div>
                  </td>
                </tr>
              ))}
              {!shown.length && <tr><td colSpan={6} className="empty">{rows.length ? "Tidak ada produk yang cocok. Ubah kata pencarian atau matikan saringan." : "Belum ada produk yang tampil di toko. Tambahkan lewat menu Produk."}</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
      <LiveFlashCard key={`${flash?.id ?? 0}-${flash?.flash_end ?? ""}`} flash={flash} />
      {chatOn ? <ChatPanel /> : (
        <p className="card text-[13px] text-zinc-600">Komentar website belum aktif. Aktifkan di <strong>Pengaturan Toko</strong>, bagian <strong>Live &amp; Membership</strong>, pilihan <strong>Komentar di layar live</strong>.</p>
      )}
      <div className="savebar">
        <button type="button" className="btn" disabled={save.pending}
          onClick={() => save.exec(() => saveLiveSessionAction(rows.map((r) => ({ id: r.id, on: r.live, order: r.live_order })), pin), () => router.refresh())}>
          {save.pending ? "Menyimpan…" : "Simpan sesi live"}
        </button>
        <div className="flex-1"><Notice msg={save.msg ?? pinA.msg} /></div>
      </div>
    </>
  );
}
