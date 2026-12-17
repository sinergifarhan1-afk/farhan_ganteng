"use client";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { liveChatAction, pinLiveAction, saveLiveSessionAction } from "@/app/admin/actions";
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

export function LiveSession({ products, pin: pin0, chatOn }: { products: P[]; pin: number; chatOn: boolean }) {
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
                    onClick={() => pinA.exec(() => pinLiveAction(r.id), () => setPin(r.id))}>Tampilkan</button>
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
