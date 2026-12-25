"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { chatInboxAction } from "@/app/admin/actions";
import type { ChatMessage, ThreadSummary } from "@/lib/chat/store";
import { ChatPanel } from "./live-session";

const rp = (n: number) => "Rp" + Math.round(n).toLocaleString("id-ID");
const when = (iso: string) => {
  const d = new Date(iso), today = new Date().toDateString() === d.toDateString();
  return d.toLocaleString("id-ID", today ? { hour: "2-digit", minute: "2-digit" } : { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
};
const waLink = (phone: string) => "https://wa.me/62" + phone.replace(/^0/, "");

/** Kotak masuk chat pembeli + tab komentar Live. */
export function ChatInbox({ liveOn, liveWeb }: { liveOn: boolean; liveWeb: boolean }) {
  const [tab, setTab] = useState<"chat" | "live">("chat");
  return (
    <>
      <div className="seg self-start" role="tablist" aria-label="Jenis percakapan">
        <button type="button" role="tab" aria-selected={tab === "chat"} onClick={() => setTab("chat")}>Chat Pembeli</button>
        {liveOn && <button type="button" role="tab" aria-selected={tab === "live"} onClick={() => setTab("live")}>Komentar Live</button>}
      </div>
      {tab === "chat" ? <Inbox /> : liveWeb ? <ChatPanel /> : (
        <p className="card text-[13px] text-zinc-600">Komentar Live di website sedang tidak aktif. Aktifkan di Pengaturan Toko, bagian Live &amp; Membership, dengan memilih Chat live = Website.</p>
      )}
    </>
  );
}

function Inbox() {
  const [threads, setThreads] = useState<ThreadSummary[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const [msgs, setMsgs] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [err, setErr] = useState("");
  const [sending, setSending] = useState(false);
  const lastId = useRef(0);
  const listEnd = useRef<HTMLLIElement>(null);

  const loadThreads = useCallback(async () => {
    const r = await chatInboxAction({ op: "threads" });
    if (r.ok) setThreads(r.data?.threads ?? []); else setErr(r.error);
  }, []);
  const loadMsgs = useCallback(async (thread: number, reset = false) => {
    if (reset) lastId.current = 0;
    const r = await chatInboxAction({ op: "messages", thread, after: lastId.current });
    if (!r.ok) { setErr(r.error); return; }
    const got = r.data?.messages ?? [];
    if (got.length) lastId.current = got[got.length - 1].id;
    setMsgs((m) => (reset ? got : got.length ? [...m, ...got] : m));
  }, []);

  // Muat langsung lalu tiap 3 detik (dijadwalkan, bukan setState langsung di dalam effect).
  useEffect(() => {
    const first = setTimeout(loadThreads, 0);
    const t = setInterval(() => { if (!document.hidden) loadThreads(); }, 3000);
    return () => { clearTimeout(first); clearInterval(t); };
  }, [loadThreads]);
  useEffect(() => {
    if (open === null) return;
    const first = setTimeout(() => loadMsgs(open, true), 0);
    const t = setInterval(() => { if (!document.hidden) loadMsgs(open); }, 3000);
    return () => { clearTimeout(first); clearInterval(t); };
  }, [open, loadMsgs]);
  useEffect(() => { listEnd.current?.scrollIntoView({ block: "end" }); }, [msgs.length]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (open === null || !text.trim() || sending) return;
    setSending(true);
    const r = await chatInboxAction({ op: "reply", thread: open, text });
    setSending(false);
    if (!r.ok) { setErr(r.error); return; }
    setText(""); setErr("");
    await loadMsgs(open);
    loadThreads();
  }

  const cur = threads.find((t) => t.id === open);
  return (
    <div className="card grid overflow-hidden p-0 md:h-[min(640px,calc(100dvh-220px))] md:min-h-[440px] md:grid-cols-[280px_minmax(0,1fr)]">
      <section className="min-h-0 border-b border-zinc-200 md:border-r md:border-b-0" aria-label="Daftar percakapan">
        <ul className="h-full max-h-64 overflow-auto md:max-h-none">
          {threads.map((t) => (
            <li key={t.id}>
              <button type="button" onClick={() => setOpen(t.id)} aria-current={t.id === open}
                className={`flex w-full flex-col gap-0.5 border-b border-zinc-200 px-4 py-3 text-left text-sm ${t.id === open ? "bg-accent-soft" : "hover:bg-zinc-50"}`}>
                <span className="flex w-full items-center gap-2">
                  <strong className="min-w-0 flex-1 truncate">{t.name}</strong>
                  <small className="text-xs text-zinc-500">{when(t.last_at)}</small>
                  {t.unread > 0 && <span className="rounded-md bg-accent px-1.5 text-xs font-semibold text-white tabular-nums" aria-label={`${t.unread} pesan belum dibaca`}>{t.unread}</span>}
                </span>
                <span className="w-full truncate text-[13px] text-zinc-600">{t.last_text}</span>
              </button>
            </li>
          ))}
          {!threads.length && <li className="p-4 text-[13px] text-zinc-500">Belum ada chat dari pembeli. Pesan baru muncul di sini otomatis.</li>}
        </ul>
      </section>
      <section className="flex min-h-[420px] min-w-0 flex-col md:min-h-0" aria-label="Percakapan">
        {!cur ? <p className="m-auto p-4 text-center text-[13px] text-zinc-500">Pilih percakapan di daftar untuk membaca dan membalas.</p> : (
          <>
            <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-zinc-200 px-4 py-3">
              <div className="min-w-0 flex-1">
                <strong className="block truncate text-sm">{cur.name}</strong>
                <span className="code text-zinc-500">{cur.phone}</span>
                {cur.site !== "reglow" && <span className="ml-2 text-xs text-zinc-500">via {cur.site}</span>}
              </div>
              <a className="btn-2 btn-sm" href={waLink(cur.phone)} target="_blank" rel="noopener">Lanjut di WhatsApp</a>
            </header>
            <ul className="flex max-h-[440px] min-h-0 flex-1 flex-col gap-2 overflow-auto bg-zinc-50 p-4 md:max-h-none">
              {msgs.map((m) => (
                <li key={m.id} className={`max-w-[80%] rounded-xl px-3 py-2 text-sm ${m.from === "admin" ? "self-end bg-accent text-white" : "self-start border border-zinc-200 bg-white"}`}>
                  {m.product && <span className={`mb-1.5 block rounded-lg border px-2 py-1 text-xs ${m.from === "admin" ? "border-white/40" : "border-zinc-200 bg-zinc-50"}`}><span className="block font-semibold">{m.product.name}</span>{rp(m.product.price)}</span>}
                  <span className="whitespace-pre-wrap break-words">{m.text}</span>
                  <small className={`mt-1 block text-[11px] ${m.from === "admin" ? "text-white/85" : "text-zinc-500"}`}>{when(m.at)}</small>
                </li>
              ))}
              <li ref={listEnd} aria-hidden="true" />
            </ul>
            <form className="flex gap-2 border-t border-zinc-200 p-3" onSubmit={send}>
              <label className="sr-only" htmlFor="chat-reply">Balas pembeli</label>
              <input id="chat-reply" className="inp" maxLength={1000} placeholder="Tulis balasan" value={text} onChange={(e) => setText(e.target.value)} />
              <button className="btn" disabled={sending || !text.trim()}>{sending ? "Mengirim…" : "Kirim"}</button>
            </form>
          </>
        )}
        {err && <p role="alert" className="border-t border-zinc-200 px-4 py-2 text-[13px] text-red-700">{err}</p>}
      </section>
    </div>
  );
}
