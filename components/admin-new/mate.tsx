/** Potongan tampilan bersama halaman daftar admin (Order, Calon Pembeli): avatar, foto mini, gauge, panel kanan. */
import Link from "next/link";
import { RANGES, type Range } from "@/lib/admin/order-insights";
import { rupiah } from "@/lib/checkout/service";

const AVATAR = ["bg-rose-100 text-rose-700", "bg-sky-100 text-sky-700", "bg-amber-100 text-amber-800", "bg-emerald-100 text-emerald-700", "bg-violet-100 text-violet-700"];
export function Avatar({ name }: { name: string }) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const ini = ((parts[0]?.[0] ?? "?") + (parts[1]?.[0] ?? "")).toUpperCase();
  const c = AVATAR[[...name].reduce((a, ch) => a + ch.charCodeAt(0), 0) % AVATAR.length];
  return <span aria-hidden="true" className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-semibold ${c}`}>{ini}</span>;
}

/** Foto produk dari katalog (URL Supabase publik), atau dua huruf nama bila tidak ada foto. */
export function Pic({ src, name, size, className }: { src?: string; name: string; size: number; className: string }) {
  if (!src) return <span aria-hidden="true" className={`grid place-items-center text-[10px] font-medium text-zinc-500 ${className}`}>{name.slice(0, 2)}</span>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={name} width={size} height={size} loading="lazy" className={`object-cover ${className}`} />;
}

/** Tumpukan foto mini barang (maks. 3) + sisa. */
export function Thumbs({ items, imgs }: { items: { id: string; name: string; qty: number }[]; imgs: Map<string, string> }) {
  if (!items.length) return <span className="text-zinc-400">-</span>;
  return (
    <div className="flex items-center" title={items.map((i) => `${i.name} x${i.qty}`).join(", ")}>
      {items.slice(0, 3).map((it, i) => <Pic key={i} src={imgs.get(it.id)} name={it.name} size={32} className="-ml-1.5 h-8 w-8 rounded-lg border-2 border-white bg-zinc-100 first:ml-0" />)}
      {items.length > 3 && <span className="ml-1 text-xs text-zinc-500">+{items.length - 3}</span>}
    </div>
  );
}

export const shortDate = (d: Date | string) => new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(d));

/** Bar dua porsi: a warna aksen, b abu-abu. */
export function SplitBar({ a, b, label }: { a: number; b: number; label: string }) {
  const total = a + b;
  return (
    <div role="img" aria-label={label} className="flex h-2.5 gap-0.5 overflow-hidden rounded-md bg-zinc-100">
      {a > 0 && <span className="bg-accent" style={{ width: `${(a / total) * 100}%` }} />}
      {b > 0 && <span className="flex-1 bg-zinc-400" />}
    </div>
  );
}

export function RangeNav({ value, href }: { value: Range; href: (r: Range) => string }) {
  return (
    <nav className="seg" aria-label="Periode">
      {(Object.keys(RANGES) as Range[]).map((r) => (
        <Link key={r} href={href(r)} aria-current={value === r ? "page" : undefined} scroll={false}>{RANGES[r]}</Link>
      ))}
    </nav>
  );
}

export function Card({ title, aside, children }: { title: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="card">
      <div className="flex items-baseline justify-between gap-2"><h2 className="text-sm font-bold">{title}</h2>{aside && <span className="text-xs text-zinc-500">{aside}</span>}</div>
      {children}
    </section>
  );
}

/** Bar bertumpuk + legenda persentase. Warna selalu disertai label. */
export function StackBar({ parts, total }: { parts: [string, number, string][]; total: number }) {
  const pct = (n: number) => (total ? Math.round((n / total) * 100) : 0);
  return (
    <>
      <div className="mt-3 flex h-2.5 gap-0.5 overflow-hidden rounded-md bg-zinc-100">
        {parts.map(([l, n, c]) => n > 0 && <div key={l} className={c} style={{ width: `${pct(n)}%` }} title={`${l} ${pct(n)}%`} />)}
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
        {parts.map(([l, n, c]) => (
          <li key={l} className="flex items-center gap-1.5"><span className={`h-2.5 w-2.5 shrink-0 rounded-[3px] ${c}`} /><span className="truncate text-zinc-600">{l}</span><span className="ml-auto font-medium tabular-nums">{pct(n)}%</span></li>
        ))}
      </ul>
    </>
  );
}

export function MetricList({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="mt-2 divide-y divide-zinc-100 text-sm">
      {rows.map(([l, v]) => <div key={l} className="flex justify-between gap-3 py-2"><dt className="text-zinc-500">{l}</dt><dd className="font-medium tabular-nums">{v}</dd></div>)}
    </dl>
  );
}

export function ProductRank({ items, unit, empty }: { items: { name: string; qty: number; image: string }[]; unit: string; empty: string }) {
  if (!items.length) return <p className="mt-2 text-[13px] text-zinc-500">{empty}</p>;
  const max = Math.max(...items.map((t) => t.qty), 1);
  return (
    <ol className="mt-3 space-y-3">
      {items.map((t) => (
        <li key={t.name} className="flex items-center gap-3">
          <Pic src={t.image} name={t.name} size={36} className="h-9 w-9 shrink-0 rounded-lg bg-zinc-100" />
          <div className="min-w-0 flex-1">
            <div className="flex justify-between gap-3 text-[13px]"><span className="truncate" title={t.name}>{t.name}</span><span className="font-semibold whitespace-nowrap tabular-nums">{t.qty} {unit}</span></div>
            <div aria-hidden="true" className="mt-1 h-1.5 rounded-sm bg-zinc-100"><div className="h-full rounded-sm bg-indigo-500" style={{ width: `${(t.qty / max) * 100}%` }} /></div>
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Tab filter berupa tautan, dengan jumlah per tab bila diketahui. */
export function Tabs({ items, value, href, label }: { items: (readonly [string, string, number?])[]; value: string; href: (k: string) => string; label: string }) {
  return (
    <nav className="seg" aria-label={label}>
      {items.map(([k, l, n]) => <Link key={k} href={href(k)} aria-current={value === k ? "page" : undefined}>{l}{n != null && <span className="font-medium tabular-nums opacity-80">{n}</span>}</Link>)}
    </nav>
  );
}

/** Kotak cari (form GET); `keep` = parameter lain yang ikut dipertahankan. */
export function SearchForm({ value, placeholder, label, keep = {} }: { value?: string; placeholder: string; label: string; keep?: Record<string, string | undefined> }) {
  return (
    <form role="search" className="flex min-w-0 flex-[1_1_240px] gap-2 md:max-w-sm">
      {Object.entries(keep).map(([k, v]) => v && <input key={k} type="hidden" name={k} value={v} />)}
      <div className="relative min-w-0 flex-1">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-zinc-500"><path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M20 20l-4-4" /></svg>
        <input name="q" type="search" defaultValue={value} placeholder={placeholder} aria-label={label} className="inp pl-9" />
      </div>
      <button className="btn-2">Cari</button>
    </form>
  );
}

export function Pager({ page, pages, total, unit, href }: { page: number; pages: number; total: number; unit: string; href: (page: number) => string }) {
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-between gap-3 text-[13px]">
      <span className="text-zinc-500">Halaman {page} dari {pages} ({total} {unit})</span>
      <div className="flex gap-2">
        {page > 1 && <Link className="btn-2" href={href(page - 1)}>Sebelumnya</Link>}
        {page < pages && <Link className="btn-2" href={href(page + 1)}>Berikutnya</Link>}
      </div>
    </div>
  );
}

/** Tombol "Lihat" + panel rincian di kanan (popover bawaan browser, tanpa JS; Esc menutup). */
export function Drawer({ id, name, title, sub, children, footer }: { id: string; name: string; title: string; sub?: React.ReactNode; children: React.ReactNode; footer: React.ReactNode }) {
  return (
    <>
      <button type="button" popoverTarget={id} aria-label={`Lihat ${name}`} className="btn-2 btn-sm">Lihat</button>
      <div id={id} popover="auto" role="dialog" aria-label={title} className="drawer text-left text-sm">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1"><div className="text-base font-bold break-words">{title}</div>{sub && <div className="mt-0.5 text-xs break-words text-zinc-500">{sub}</div>}</div>
          <button type="button" popoverTarget={id} popoverTargetAction="hide" className="btn-2 btn-sm">Tutup</button>
        </div>
        <div className="mt-5 space-y-5">{children}</div>
        <div className="mt-6 flex flex-wrap gap-2 *:flex-1">{footer}</div>
      </div>
    </>
  );
}

/** Daftar barang di dalam panel rincian. */
export function ItemLines({ items, imgs }: { items: { id: string; name: string; qty: number; price: number }[]; imgs: Map<string, string> }) {
  return (
    <ul className="space-y-2.5">
      {items.map((it, i) => (
        <li key={i} className="flex items-center gap-3">
          <Pic src={imgs.get(it.id)} name={it.name} size={40} className="h-10 w-10 shrink-0 rounded-lg bg-zinc-100" />
          <span className="min-w-0 flex-1"><span className="line-clamp-2">{it.name}</span><span className="text-xs text-zinc-500">x{it.qty}</span></span>
          <span className="tabular-nums">{rupiah(it.price * it.qty)}</span>
        </li>
      ))}
    </ul>
  );
}
