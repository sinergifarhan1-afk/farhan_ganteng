"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import s from "./akun.module.css";

export interface OrderCard {
  code: string; created: string; total: number; status: string; tone: "wait" | "go" | "done" | "fail";
  steps: { title: string; done: boolean }[]; resi: string; courier: string; canTrack: boolean; pending: boolean;
  items: { name: string; qty: number; price: number }[]; reorder: string;
}
type Line = { time: string; text: string; place: string };

const rp = (n: number) => "Rp" + Math.round(n).toLocaleString("id-ID");
const date = (iso: string) => new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });
const wa = (cs: string, text: string) => (cs ? `https://wa.me/${cs}?text=${encodeURIComponent(text)}` : "");

async function call(url: string, body?: unknown) {
  const r = await fetch(url, body === undefined ? { cache: "no-store" } : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.message || "Terjadi kesalahan. Coba lagi.");
  return j;
}

function Head({ title, right }: { title: string; right?: React.ReactNode }) {
  return <header className={s.head}><Link href="/" className={s.back} aria-label="Kembali ke toko">‹</Link><h1>{title}</h1>{right}</header>;
}

export function AkunLogin({ storeName, cs }: { storeName: string; cs: string }) {
  const [phone, setPhone] = useState("");
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr("");
    try { await call("/api/akun/login", { phone, password: pw }); location.reload(); } catch (x) { setErr((x as Error).message); setBusy(false); }
  };
  const help = wa(cs, "Halo admin, saya minta link untuk membuat password akun lacak pesanan. Nomor WhatsApp saya: " + phone);
  return (
    <div className={s.page}>
      <Head title="Masuk" />
      <form className={s.login} onSubmit={submit}>
        <h2>Lacak pesanan di {storeName}</h2>
        <p className={s.muted}>Masuk dengan nomor WhatsApp yang dipakai saat memesan dan password yang kamu buat lewat link di WhatsApp.</p>
        <label htmlFor="ak-phone">Nomor WhatsApp</label>
        <input id="ak-phone" inputMode="tel" autoComplete="tel" placeholder="08xxxxxxxxxx" value={phone} onChange={(e) => setPhone(e.target.value)} required />
        <label htmlFor="ak-pw">Password</label>
        <div className={s.pw}>
          <input id="ak-pw" type={show ? "text" : "password"} autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} required />
          <button type="button" onClick={() => setShow(!show)} aria-pressed={show}>{show ? "Sembunyikan" : "Lihat"}</button>
        </div>
        {err && <p role="alert" className={s.err}>{err}</p>}
        <button className={s.primary} disabled={busy}>{busy ? "Memproses…" : "Masuk"}</button>
        {help && <a className={s.link} href={help} target="_blank" rel="noopener">Belum punya password atau lupa? Minta link ke CS lewat WhatsApp</a>}
      </form>
    </div>
  );
}

const TABS = [["semua", "Semua"], ["wait", "Belum Bayar"], ["Dikemas", "Dikemas"], ["Dikirim", "Dikirim"], ["done", "Selesai"]] as const;

export function AkunView({ storeName, cs, name, phone, mustChange, orders }: { storeName: string; cs: string; name: string; phone: string; mustChange: boolean; orders: OrderCard[] }) {
  const [tab, setTab] = useState("semua");
  const [pwOpen, setPwOpen] = useState(mustChange);
  const shown = useMemo(() => orders.filter((o) => tab === "semua" || o.tone === tab || o.status === tab), [orders, tab]);
  const out = async () => { await call("/api/akun/logout", {}).catch(() => null); location.reload(); };
  return (
    <div className={s.page}>
      <Head title="Pesanan Saya" right={<button type="button" className={s.headBtn} onClick={out}>Keluar</button>} />
      <section className={s.me}>
        <span className={s.avatar} aria-hidden="true">{(name || "P").charAt(0).toUpperCase()}</span>
        <div><b>{name || "Pelanggan"}</b><small>{phone} · {storeName}</small></div>
        <button type="button" className={s.ghost} onClick={() => setPwOpen(!pwOpen)} aria-expanded={pwOpen}>Ganti password</button>
      </section>
      {pwOpen && <PasswordForm first={mustChange} onDone={() => setPwOpen(false)} />}
      <nav className={s.tabs} aria-label="Filter pesanan">
        {TABS.map(([k, label]) => (
          <button key={k} type="button" aria-pressed={tab === k} className={tab === k ? s.tabOn : ""} onClick={() => setTab(k)}>{label}</button>
        ))}
      </nav>
      {shown.length ? shown.map((o) => <Order key={o.code} o={o} cs={cs} />) : (
        <p className={s.empty}>{orders.length ? "Tidak ada pesanan di bagian ini." : "Belum ada pesanan dengan nomor ini."} <Link href="/">Belanja sekarang</Link></p>
      )}
    </div>
  );
}

function PasswordForm({ first, onDone }: { first: boolean; onDone: () => void }) {
  const [a, setA] = useState(""); const [b, setB] = useState("");
  const [msg, setMsg] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr(""); setMsg("");
    try { await call("/api/akun/password", { old: a, new: b }); setMsg("Password diganti."); setA(""); setB(""); setTimeout(onDone, 1200); }
    catch (x) { setErr((x as Error).message); }
    setBusy(false);
  };
  return (
    <form className={s.card} onSubmit={submit}>
      <h2 className={s.cardTitle}>Ganti password</h2>
      {first && <p className={s.muted}>Buat password yang mudah kamu ingat (minimal 8 karakter).</p>}
      <label htmlFor="ak-old">Password lama</label>
      <input id="ak-old" type="password" autoComplete="current-password" value={a} onChange={(e) => setA(e.target.value)} required />
      <label htmlFor="ak-new">Password baru</label>
      <input id="ak-new" type="password" autoComplete="new-password" minLength={8} value={b} onChange={(e) => setB(e.target.value)} required />
      {err && <p role="alert" className={s.err}>{err}</p>}
      {msg && <p role="status" className={s.ok}>{msg}</p>}
      <div className={s.row}><button className={s.primary} disabled={busy}>Simpan</button><button type="button" className={s.ghost} onClick={onDone}>Nanti</button></div>
    </form>
  );
}

function Order({ o, cs }: { o: OrderCard; cs: string }) {
  const [lines, setLines] = useState<Line[] | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const track = async () => {
    if (lines) { setLines(null); return; }
    setBusy(true); setNote("");
    try { const j = await call("/api/akun/lacak?order=" + encodeURIComponent(o.code)); setLines(j.history || []); if (j.message) setNote(j.message); }
    catch (x) { setNote((x as Error).message); setLines([]); }
    setBusy(false);
  };
  const help = wa(cs, `Halo admin, saya mau tanya pesanan ${o.code}`);
  const done = o.steps.filter((x) => x.done).length;
  return (
    <article className={s.order}>
      <div className={s.orderTop}><span>{o.code}</span><b className={s["tone_" + o.tone]}>{o.status}</b></div>
      <ul className={s.items}>
        {o.items.map((i, k) => <li key={k}><span className={s.thumb} aria-hidden="true">{i.name.charAt(0)}</span><span className={s.iname}>{i.name}<small>x{i.qty}</small></span><b>{rp(i.price * i.qty)}</b></li>)}
      </ul>
      <div className={s.total}><small>{date(o.created)}</small><span>Total Pesanan: <b>{rp(o.total)}</b></span></div>
      {o.tone !== "fail" && (
        <ol className={s.steps} aria-label={`Status: ${o.status}`} style={{ ["--p" as string]: `${((Math.max(1, done) - 1) / (o.steps.length - 1)) * 100}%` }}>
          {o.steps.map((x) => <li key={x.title} className={x.done ? s.stepOn : ""}><i aria-hidden="true" />{x.title}</li>)}
        </ol>
      )}
      {o.resi && (
        <div className={s.resi}>
          <span>{o.courier || "Kurir"} · No. Resi <b>{o.resi}</b></span>
          <button type="button" onClick={() => { navigator.clipboard?.writeText(o.resi); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>{copied ? "Disalin" : "Salin"}</button>
        </div>
      )}
      {lines && (
        <div className={s.track}>
          {note && <p className={s.muted}>{note}</p>}
          {lines.length ? <ol>{lines.map((l, k) => <li key={k} className={k === 0 ? s.trackNow : ""}><b>{l.text}</b><small>{[l.time, l.place].filter(Boolean).join(" · ")}</small></li>)}</ol>
            : !note && <p className={s.muted}>Belum ada riwayat dari kurir. Paket biasanya mulai terlacak setelah diserahkan ke kurir.</p>}
        </div>
      )}
      <div className={s.actions}>
        {help && <a className={s.ghost} href={help} target="_blank" rel="noopener">Hubungi CS</a>}
        {o.canTrack && <button type="button" className={s.ghost} onClick={track} disabled={busy} aria-expanded={!!lines}>{busy ? "Memuat…" : lines ? "Tutup Lacak" : "Lacak Paket"}</button>}
        {o.pending ? <a className={s.primary} href={`/terima-kasih?order=${encodeURIComponent(o.code)}`}>Bayar Sekarang</a>
          : o.reorder && <a className={s.primary} href={o.reorder}>Beli Lagi</a>}
      </div>
    </article>
  );
}

/** Halaman buat password dari link WhatsApp (sekali pakai). */
export function AkunSetup({ token, name, phone, cs }: { token: string; name: string; phone: string; cs: string }) {
  const [a, setA] = useState(""); const [b, setB] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const help = wa(cs, "Halo admin, link buat password akun saya sudah tidak berlaku. Mohon kirim link baru.");
  if (!token) {
    return (
      <div className={s.page}>
        <Head title="Buat Password" />
        <div className={s.login}>
          <h2>Link sudah tidak berlaku</h2>
          <p className={s.muted}>Link hanya bisa dipakai sekali dan berlaku 3 hari. Minta link baru ke CS, atau masuk bila sudah punya password.</p>
          <Link className={s.primary} href="/akun">Masuk</Link>
          {help && <a className={s.link} href={help} target="_blank" rel="noopener">Minta link baru lewat WhatsApp</a>}
        </div>
      </div>
    );
  }
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (a !== b) { setErr("Kedua password tidak sama."); return; }
    setBusy(true); setErr("");
    try { await call("/api/akun/atur", { token, password: a }); location.replace("/akun"); } catch (x) { setErr((x as Error).message); setBusy(false); }
  };
  return (
    <div className={s.page}>
      <Head title="Buat Password" />
      <form className={s.login} onSubmit={submit}>
        <h2>Halo{name ? ` ${name}` : ""}, buat password akunmu</h2>
        <p className={s.muted}>Dipakai untuk masuk dan melacak pesanan. Nomor WhatsApp kamu: <b>{phone}</b></p>
        <input type="text" name="username" autoComplete="username" value={phone} readOnly hidden />
        <label htmlFor="ak-new1">Password baru (min. 8 karakter)</label>
        <div className={s.pw}>
          <input id="ak-new1" type={show ? "text" : "password"} autoComplete="new-password" minLength={8} value={a} onChange={(e) => setA(e.target.value)} required />
          <button type="button" onClick={() => setShow(!show)} aria-pressed={show}>{show ? "Sembunyikan" : "Lihat"}</button>
        </div>
        <label htmlFor="ak-new2">Ulangi password</label>
        <input id="ak-new2" type={show ? "text" : "password"} autoComplete="new-password" minLength={8} value={b} onChange={(e) => setB(e.target.value)} required />
        {err && <p role="alert" className={s.err}>{err}</p>}
        <button className={s.primary} disabled={busy}>{busy ? "Menyimpan…" : "Simpan & Masuk"}</button>
      </form>
    </div>
  );
}
