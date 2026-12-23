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
  return (
    <header className={s.head}>
      <Link href="/" className={s.back} aria-label="Kembali ke toko">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5 M11 6l-6 6 6 6" /></svg>
      </Link>
      {title ? <h1>{title}</h1> : <span className={s.headFill} />}
      <span className={s.headSide}>{right}</span>
    </header>
  );
}

function Eye({ show, onClick }: { show: boolean; onClick: () => void }) {
  return (
    <button type="button" className={s.eye} onClick={onClick} aria-pressed={show} aria-label={show ? "Sembunyikan password" : "Lihat password"}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" />{!show && <path d="M4 4l16 16" />}
      </svg>
    </button>
  );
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
      <Head title="" />
      <div className={s.hero}>
        <h2>Masuk ke akunmu</h2>
        <p>Sudah pernah belanja di {storeName}? Masuk untuk lacak pesanan, kumpulkan poin, dan tukar produk.</p>
      </div>
      <form className={s.login} onSubmit={submit}>
        <label htmlFor="ak-phone">Nomor WhatsApp</label>
        <div className={s.field}>
          <input id="ak-phone" inputMode="tel" autoComplete="tel" placeholder="08xxxxxxxxxx" value={phone} onChange={(e) => setPhone(e.target.value)} required />
        </div>
        <label htmlFor="ak-pw">Password</label>
        <div className={s.field}>
          <input id="ak-pw" type={show ? "text" : "password"} autoComplete="current-password" placeholder="Masukkan password" value={pw} onChange={(e) => setPw(e.target.value)} required />
          <Eye show={show} onClick={() => setShow(!show)} />
        </div>
        {help && <a className={s.forgot} href={help} target="_blank" rel="noopener">Lupa password?</a>}
        {err && <p role="alert" className={s.err}>{err}</p>}
        <button className={s.primary} disabled={busy}>{busy ? "Memproses…" : "Masuk"}</button>
        <p className={s.note}>Password dibuat lewat link yang dikirim ke WhatsApp setelah pesananmu diproses.{help && <> Belum dapat? <a href={help} target="_blank" rel="noopener">Minta ke CS</a></>}</p>
      </form>
      <section className={s.buyer} aria-labelledby="ak-buyer">
        <b id="ak-buyer">Mau bikin profil? Mulai pesanan pertamamu dulu</b>
        <p>Profil hanya untuk pembeli {storeName}. Begini caranya:</p>
        <ol>
          <li>Pesan produk di toko (COD atau transfer).</li>
          <li>Setelah pesanan diproses, kami kirim link buat password ke WhatsApp-mu.</li>
          <li>Masuk di sini untuk lacak pesanan, kumpulkan poin, dan tukar produk.</li>
        </ol>
        <Link className={s.primary} href="/">Mulai pesanan pertama</Link>
      </section>
    </div>
  );
}

const TABS = [["semua", "Semua"], ["wait", "Belum Bayar"], ["Dikemas", "Dikemas"], ["Dikirim", "Dikirim"], ["done", "Selesai"]] as const;

export interface PointRow { reason: "earn" | "redeem" | "refund"; delta: number; code: string; at: string }
export interface Reward { id: string; name: string; image: string; points: number }
interface PointsData { balance: number; history: PointRow[]; rewards: Reward[]; since: string }

const pts = (n: number) => Math.round(n).toLocaleString("id-ID");
const REASON: Record<PointRow["reason"], string> = { earn: "Poin dari pesanan", redeem: "Tukar poin", refund: "Poin dikembalikan" };

type MenuKey = "profil" | "pesanan" | "poin" | "tukar" | "kontak" | "toko";
const ICON: Record<MenuKey, string> = {
  profil: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21a8 8 0 0 1 16 0",
  pesanan: "M5 4h14v16H5z M9 9h6 M9 13h6 M9 17h4",
  poin: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M9 9.5h4.5a1.75 1.75 0 0 1 0 3.5H10.5a1.75 1.75 0 0 0 0 3.5H15 M12 7.5v1.5 M12 16.5V18",
  tukar: "M4 8h13l-3-3 M20 16H7l3 3",
  kontak: "M4 20l1.3-4A8 8 0 1 1 8 18.7z",
  toko: "M3 9l1.5-5h15L21 9 M4 9v11h16V9 M3 9h18 M9 20v-6h6v6",
};

/** Satu menu: klik judul untuk membuka/menutup isinya (dropdown). */
function Menu({ k, title, hint, open, onToggle, children }: { k: MenuKey; title: string; hint?: string; open: boolean; onToggle: () => void; children: React.ReactNode }) {
  const id = `akun-${k}`;
  return (
    <div className={s.menu}>
      <button type="button" className={s.menuHead} aria-expanded={open} aria-controls={id} onClick={onToggle}>
        <span className={s.menuIco} aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={ICON[k]} /></svg></span>
        <span className={s.menuTitle}>{title}</span>
        {hint && <span className={s.menuHint}>{hint}</span>}
        <span className={s.chev} aria-hidden="true">›</span>
      </button>
      <div id={id} className={s.menuBody} data-open={open ? "" : undefined} role="region" aria-label={title}>
        <div inert={!open}>{children}</div>
      </div>
    </div>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return <section className={s.group} aria-label={label}><h3 className={s.groupLabel}>{label}</h3>{children}</section>;
}

/** Ikon kontak sederhana (bukan logo resmi), warna khas tiap kanal + label teks. */
const CONTACT = {
  wa: { label: "WhatsApp", sub: "Chat CS, balasan paling cepat", color: "#25d366", d: "M4 20l1.3-4A8 8 0 1 1 8 18.7z M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8a4 4 0 0 1-1.8-1.8l.8-1-1-2z" },
  ig: { label: "Instagram", sub: "Info produk, promo, dan tips", color: "#e1306c", d: "M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4z M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M17.5 6.5h.01" },
  tt: { label: "TikTok", sub: "Video tutorial dan live", color: "#111111", d: "M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5 M14 3c.5 2.5 2.3 4.2 5 4.5" },
} as const;

function ContactLink({ kind, href, handle }: { kind: keyof typeof CONTACT; href: string; handle?: string }) {
  const c = CONTACT[kind];
  return (
    <a className={s.contact} href={href} target="_blank" rel="noopener noreferrer">
      <span className={s.contactIco} style={{ background: c.color }} aria-hidden="true">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={c.d} /></svg>
      </span>
      <span className={s.contactText}><b>{c.label}</b><small>{handle || c.sub}</small></span>
      <span className={s.chev} aria-hidden="true">›</span>
    </a>
  );
}
const handleOf = (url: string) => { const m = /\/(@?[\w.]+)\/?$/.exec(url); return m ? (m[1].startsWith("@") ? m[1] : "@" + m[1]) : ""; };

export function AkunView({ storeName, cs, name: name0, email: email0, phone, mustChange, orders, points, social }: { storeName: string; cs: string; name: string; email: string; phone: string; mustChange: boolean; orders: OrderCard[]; points: PointsData | null; social: { instagram: string; tiktok: string } }) {
  const [tab, setTab] = useState("semua");
  const [prof, setProf] = useState({ name: name0, email: email0 });
  const [editOpen, setEditOpen] = useState(false);
  const { name, email } = prof;
  const [pwOpen, setPwOpen] = useState(mustChange);
  const [open, setOpen] = useState<Set<MenuKey>>(() => new Set(mustChange ? ["profil"] : ["pesanan"]));
  const toggle = (k: MenuKey) => setOpen((o) => { const n = new Set(o); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  const shown = useMemo(() => orders.filter((o) => tab === "semua" || o.tone === tab || o.status === tab), [orders, tab]);
  const out = async () => { await call("/api/akun/logout", {}).catch(() => null); location.reload(); };
  const unpaid = orders.filter((o) => o.pending).length;
  const help = wa(cs, `Halo admin ${storeName}, saya mau bertanya. Nomor WhatsApp saya: ${phone}`);
  return (
    <div className={s.page}>
      <Head title="Profil" />
      <section className={s.me}>
        <span className={s.avatar} aria-hidden="true">{(name || "P").charAt(0).toUpperCase()}</span>
        <div><b>{name || "Pelanggan"}</b><small>{email || phone}</small></div>
        {points && <button type="button" className={s.pointChip} onClick={() => setOpen((o) => new Set(o).add("poin"))}>{pts(points.balance)} poin</button>}
      </section>

      <Group label="Info Akun">
      <Menu k="profil" title="Profil Saya" open={open.has("profil")} onToggle={() => toggle("profil")}>
        {editOpen ? (
          <ProfileForm name={name} email={email} phone={phone} onDone={(p) => { if (p) setProf(p); setEditOpen(false); }} />
        ) : (
          <>
            <dl className={s.profile}>
              <div><dt>Nama</dt><dd>{name || "-"}</dd></div>
              <div><dt>Nomor WhatsApp</dt><dd>{phone}</dd></div>
              <div><dt>Email</dt><dd>{email || "-"}</dd></div>
              <div><dt>Toko</dt><dd>{storeName}</dd></div>
            </dl>
            <div className={`${s.pad} ${s.row}`}>
              <button type="button" className={s.dark} onClick={() => setEditOpen(true)}>Edit profil</button>
              <button type="button" className={s.ghost} onClick={() => setPwOpen(!pwOpen)} aria-expanded={pwOpen}>Ganti password</button>
            </div>
          </>
        )}
        {pwOpen && <PasswordForm first={mustChange} onDone={() => setPwOpen(false)} />}
      </Menu>

      <Menu k="pesanan" title="Pesanan Saya" hint={unpaid ? `${unpaid} belum bayar` : orders.length ? `${orders.length} pesanan` : undefined} open={open.has("pesanan")} onToggle={() => toggle("pesanan")}>
        <nav className={s.tabs} aria-label="Filter pesanan">
          {TABS.map(([k, label]) => (
            <button key={k} type="button" aria-pressed={tab === k} className={tab === k ? s.tabOn : ""} onClick={() => setTab(k)}>{label}</button>
          ))}
        </nav>
        {shown.length ? shown.map((o) => <Order key={o.code} o={o} cs={cs} />) : (
          <p className={s.empty}>{orders.length ? "Tidak ada pesanan di bagian ini." : "Belum ada pesanan dengan nomor ini."} <Link href="/">Belanja sekarang</Link></p>
        )}
      </Menu>

      </Group>

      {points && (
      <Group label="Poin & Hadiah">
        <Menu k="poin" title="Poin Saya" hint={`${pts(points.balance)} poin`} open={open.has("poin")} onToggle={() => toggle("poin")}>
          <div className={s.balance}><small>Saldo poin</small><b>{pts(points.balance)}</b><span>Setara Rp{pts(points.balance)} untuk tukar produk</span></div>
          <p className={`${s.muted} ${s.pad}`}>Tiap Rp1.000 harga produk (setelah diskon) dapat 50 poin. Poin masuk saat pesanan sudah diterima.</p>
          {points.history.length ? (
            <ul className={s.ledger}>
              {points.history.map((h, i) => (
                <li key={i}><span><b>{REASON[h.reason]}</b><small>{h.code ? `${h.code} · ` : ""}{date(h.at)}</small></span>
                  <b className={h.delta >= 0 ? s.plus : s.minus}>{h.delta >= 0 ? "+" : ""}{pts(h.delta)}</b></li>
              ))}
            </ul>
          ) : <p className={s.empty}>Belum ada riwayat poin. Poin pertama masuk saat pesananmu diterima.</p>}
        </Menu>

        <Menu k="tukar" title="Tukar Poin" hint="1 poin = Rp1" open={open.has("tukar")} onToggle={() => toggle("tukar")}>
          <p className={`${s.muted} ${s.pad}`}>Harga produk dibayar dengan poin. Ongkir dan biaya tetap dibayar saat checkout (COD atau transfer).</p>
          {points.rewards.length ? (
            <ul className={s.rewards}>
              {points.rewards.map((r) => {
                const short = r.points - points.balance;
                return (
                  <li key={r.id}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {r.image ? <img src={r.image} alt="" width={56} height={56} loading="lazy" /> : <span className={s.thumb} aria-hidden="true">{r.name.charAt(0)}</span>}
                    <span className={s.iname}>{r.name}<small className={s.rewardPts}>{pts(r.points)} poin</small></span>
                    {short > 0
                      ? <span className={s.short}>Kurang {pts(short)}</span>
                      : <a className={s.primary} href={`/checkout?tukar=1&rg_items=${encodeURIComponent(r.id)}:1`}>Tukar</a>}
                  </li>
                );
              })}
            </ul>
          ) : <p className={s.empty}>Belum ada produk yang bisa ditukar.</p>}
        </Menu>
      </Group>
      )}

      <Group label="Bantuan">
      <Menu k="kontak" title="Hubungi Kami" open={open.has("kontak")} onToggle={() => toggle("kontak")}>
        <p className={`${s.muted} ${s.pad}`}>Ada pertanyaan soal pesanan, produk, atau poin? Hubungi kami di sini.</p>
        <div className={s.contacts}>
          {help && <ContactLink kind="wa" href={help} />}
          {social.instagram && <ContactLink kind="ig" href={social.instagram} handle={handleOf(social.instagram)} />}
          {social.tiktok && <ContactLink kind="tt" href={social.tiktok} handle={handleOf(social.tiktok)} />}
          {!help && !social.instagram && !social.tiktok && <p className={`${s.muted} ${s.pad}`}>Kontak belum diatur.</p>}
        </div>
      </Menu>

      <Menu k="toko" title="Kunjungi Toko" open={open.has("toko")} onToggle={() => toggle("toko")}>
        <div className={s.pad}>
          <p className={s.muted}>Lihat produk terbaru, promo, dan ulasan pembeli di {storeName}.</p>
          <Link className={s.primary} href="/">Buka toko</Link>
        </div>
      </Menu>
      </Group>

      <button type="button" className={s.logout} onClick={out}>Keluar</button>
    </div>
  );
}

function ProfileForm({ name, email, phone, onDone }: { name: string; email: string; phone: string; onDone: (p?: { name: string; email: string }) => void }) {
  const [n, setN] = useState(name); const [m, setM] = useState(email);
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr("");
    try { const j = await call("/api/akun/profil", { name: n, email: m }); onDone({ name: j.name, email: j.email }); }
    catch (x) { setErr((x as Error).message); setBusy(false); }
  };
  return (
    <form className={s.card} onSubmit={submit}>
      <h2 className={s.cardTitle}>Edit profil</h2>
      <label htmlFor="ak-name">Nama</label>
      <input id="ak-name" autoComplete="name" minLength={2} maxLength={60} value={n} onChange={(e) => setN(e.target.value)} required />
      <label htmlFor="ak-email">Email (opsional)</label>
      <input id="ak-email" type="email" inputMode="email" autoComplete="email" maxLength={100} placeholder="nama@email.com" value={m} onChange={(e) => setM(e.target.value)} />
      <label htmlFor="ak-wa">Nomor WhatsApp</label>
      <input id="ak-wa" value={phone} readOnly aria-describedby="ak-wa-note" />
      <small id="ak-wa-note" className={s.hint}>Nomor dipakai untuk masuk, jadi tidak bisa diubah di sini. Hubungi CS bila perlu ganti nomor.</small>
      {err && <p role="alert" className={s.err}>{err}</p>}
      <div className={s.row}><button className={s.dark} disabled={busy}>{busy ? "Menyimpan…" : "Simpan"}</button><button type="button" className={s.ghost} onClick={() => onDone()}>Batal</button></div>
    </form>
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
      <div className={s.row}><button className={s.dark} disabled={busy}>Simpan</button><button type="button" className={s.ghost} onClick={onDone}>Nanti</button></div>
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
        <Head title="" />
        <div className={s.hero}>
          <h2>Link sudah tidak berlaku</h2>
          <p>Link hanya bisa dipakai sekali dan berlaku 3 hari. Minta link baru ke CS, atau masuk bila sudah punya password.</p>
        </div>
        <div className={s.login}>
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
      <Head title="" />
      <div className={s.hero}>
        <h2>Halo{name ? ` ${name}` : ""}, buat password akunmu</h2>
        <p>Dipakai untuk masuk dan melacak pesanan. Nomor WhatsApp kamu: <b>{phone}</b></p>
      </div>
      <form className={s.login} onSubmit={submit}>
        <input type="text" name="username" autoComplete="username" value={phone} readOnly hidden />
        <label htmlFor="ak-new1">Password baru (min. 8 karakter)</label>
        <div className={s.field}>
          <input id="ak-new1" type={show ? "text" : "password"} autoComplete="new-password" minLength={8} value={a} onChange={(e) => setA(e.target.value)} required />
          <Eye show={show} onClick={() => setShow(!show)} />
        </div>
        <label htmlFor="ak-new2">Ulangi password</label>
        <input className={s.solo} id="ak-new2" type={show ? "text" : "password"} autoComplete="new-password" minLength={8} value={b} onChange={(e) => setB(e.target.value)} required />
        {err && <p role="alert" className={s.err}>{err}</p>}
        <button className={s.primary} disabled={busy}>{busy ? "Menyimpan…" : "Simpan & Masuk"}</button>
      </form>
    </div>
  );
}
