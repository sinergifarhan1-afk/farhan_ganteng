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
    <div>
      <div className="mb-4 flex gap-2" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "chat"} className={tab === "chat" ? "btn" : "btn-2"} onClick={() => setTab("chat")}>Chat Pembeli</button>
        {liveOn && <button type="button" role="tab" aria-selected={tab === "live"} className={tab === "live" ? "btn" : "btn-2"} onClick={() => setTab("live")}>Komentar Live</button>}
      </div>
      {tab === "chat" ? <Inbox /> : liveWeb ? <ChatPanel /> : (
        <p className="card max-w-3xl text-sm text-zinc-600">Komentar Live di website sedang tidak aktif. Aktifkan di Pengaturan Toko → Live &amp; Membership → Chat live = Website.</p>
      )}
    </div>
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
  const listEnd = useRef<HTMLDivElement>(null);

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
    <div className="grid max-w-5xl gap-4 md:grid-cols-[300px_1fr]">
      <section className="card p-0" aria-label="Daftar percakapan">
        <ul className="max-h-[560px] overflow-auto">
          {threads.map((t) => (
            <li key={t.id}>
              <button type="button" onClick={() => setOpen(t.id)} aria-current={t.id === open}
                className={`flex w-full flex-col gap-0.5 border-b border-zinc-100 px-3 py-2 text-left text-sm hover:bg-zinc-50 ${t.id === open ? "bg-brand/5" : ""}`}>
                <span className="flex items-center gap-2">
                  <strong className="flex-1 truncate">{t.name}</strong>
                  <small className="text-xs text-zinc-500">{when(t.last_at)}</small>
                  {t.unread > 0 && <span className="rounded-full bg-brand px-1.5 text-xs text-white" aria-label={`${t.unread} pesan belum dibaca`}>{t.unread}</span>}
                </span>
                <span className="truncate text-zinc-600">{t.last_text}</span>
              </button>
            </li>
          ))}
          {!threads.length && <li className="p-3 text-sm text-zinc-500">Belum ada chat dari pembeli.</li>}
        </ul>
      </section>
      <section className="card flex min-h-[420px] flex-col" aria-label="Percakapan">
        {!cur ? <p className="m-auto text-sm text-zinc-500">Pilih percakapan di kiri.</p> : (
          <>
            <header className="mb-2 flex items-center gap-3 border-b border-zinc-100 pb-2 text-sm">
              <strong>{cur.name}</strong>
              <a className="text-brand underline" href={waLink(cur.phone)} target="_blank" rel="noopener">{cur.phone} (WhatsApp)</a>
              {cur.site !== "reglow" && <span className="text-xs text-zinc-500">via {cur.site}</span>}
            </header>
            <ul className="flex max-h-[440px] flex-1 flex-col gap-2 overflow-auto py-2">
              {msgs.map((m) => (
                <li key={m.id} className={`max-w-[80%] rounded-lg px-3 py-2 text-sm ${m.from === "admin" ? "self-end bg-brand text-white" : "self-start bg-zinc-100"}`}>
                  {m.product && <span className={`mb-1 block rounded border px-2 py-1 text-xs ${m.from === "admin" ? "border-white/40" : "border-zinc-300 bg-white"}`}>🛍️ {m.product.name} · {rp(m.product.price)}</span>}
                  <span className="whitespace-pre-wrap break-words">{m.text}</span>
                  <small className={`mt-1 block text-[11px] ${m.from === "admin" ? "text-white/80" : "text-zinc-500"}`}>{when(m.at)}</small>
                </li>
              ))}
              <div ref={listEnd} />
            </ul>
            <form className="mt-2 flex gap-2" onSubmit={send}>
              <label className="sr-only" htmlFor="chat-reply">Balas pembeli</label>
              <input id="chat-reply" className="inp" maxLength={1000} placeholder="Tulis balasan…" value={text} onChange={(e) => setText(e.target.value)} />
              <button className="btn" disabled={sending || !text.trim()}>Kirim</button>
            </form>
          </>
        )}
        {err && <p role="alert" className="mt-2 text-sm text-red-700">{err}</p>}
      </section>
    </div>
  );
}
