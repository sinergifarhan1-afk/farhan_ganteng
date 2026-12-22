/** Potongan tampilan bersama halaman daftar admin (Order, Calon Pembeli): avatar, foto mini, gauge, panel kanan. */
import Link from "next/link";
import { RANGES, type Range } from "@/lib/admin/order-insights";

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

/** Setengah lingkaran dua porsi (a gelap, b warna kedua). */
export function Gauge({ a, b, label, colors = ["#101820", "#c2361a"] }: { a: number; b: number; label: string; colors?: [string, string] }) {
  const total = a + b;
  const len = Math.PI * 80;
  const t = total ? (a / total) * len : 0;
  const arc = "M20 100 A80 80 0 0 1 180 100";
  return (
    <svg viewBox="0 0 200 110" className="w-full" role="img" aria-label={label}>
      <path d={arc} fill="none" stroke="#eef0f3" strokeWidth="18" strokeLinecap="round" />
      {total > 0 && <path d={arc} fill="none" stroke={colors[1]} strokeWidth="18" strokeLinecap="round" />}
      {t > 0 && <path d={arc} fill="none" stroke={colors[0]} strokeWidth="18" strokeLinecap="round" strokeDasharray={`${t} ${len}`} />}
    </svg>
  );
}

export function RangeNav({ value, href }: { value: Range; href: (r: Range) => string }) {
  return (
    <nav className="flex rounded-lg bg-zinc-100 p-1 text-xs" aria-label="Periode">
      {(Object.keys(RANGES) as Range[]).map((r) => (
        <Link key={r} href={href(r)} aria-current={value === r ? "page" : undefined} scroll={false}
          className={`flex-1 rounded-md px-2 py-1.5 text-center transition-colors ${value === r ? "bg-white font-medium text-zinc-900 shadow-sm" : "text-zinc-500 hover:text-zinc-800"}`}>{RANGES[r]}</Link>
      ))}
    </nav>
  );
}

export function Card({ title, aside, children }: { title: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-zinc-200 p-4">
      <div className="flex items-baseline justify-between gap-2"><h2 className="text-sm font-semibold">{title}</h2>{aside && <span className="text-xs text-zinc-500">{aside}</span>}</div>
      {children}
    </section>
  );
}

/** Bar bertumpuk + legenda persentase. Warna selalu disertai label. */
export function StackBar({ parts, total }: { parts: [string, number, string][]; total: number }) {
  const pct = (n: number) => (total ? Math.round((n / total) * 100) : 0);
  return (
    <>
      <div className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-zinc-100">
        {parts.map(([l, n, c]) => n > 0 && <div key={l} className={c} style={{ width: `${pct(n)}%` }} title={`${l} ${pct(n)}%`} />)}
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
        {parts.map(([l, n, c]) => (
          <li key={l} className="flex items-center gap-1.5"><span className={`h-2 w-2 shrink-0 rounded-full ${c}`} /><span className="truncate text-zinc-600">{l}</span><span className="ml-auto font-medium tabular-nums">{pct(n)}%</span></li>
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
  if (!items.length) return <p className="mt-2 text-sm text-zinc-500">{empty}</p>;
  return (
    <ol className="mt-3 space-y-2.5">
      {items.map((t) => (
        <li key={t.name} className="flex items-center gap-3">
          <Pic src={t.image} name={t.name} size={36} className="h-9 w-9 shrink-0 rounded-lg bg-zinc-100" />
          <span className="min-w-0 flex-1 truncate text-sm">{t.name}</span>
          <span className="text-xs whitespace-nowrap tabular-nums text-zinc-500">{t.qty} {unit}</span>
        </li>
      ))}
    </ol>
  );
}
