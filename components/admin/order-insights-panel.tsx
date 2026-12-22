import Link from "next/link";
import { RANGES, type OrderInsights, type Range } from "@/lib/admin/order-insights";
import { rupiah } from "@/lib/checkout/service";

const TRANSFER = "#101820";
const COD = "#c2361a";

/** Setengah lingkaran: porsi transfer (gelap) + COD (merah bata). */
function Gauge({ transfer, cod }: { transfer: number; cod: number }) {
  const total = transfer + cod;
  const len = Math.PI * 80; // panjang busur r=80
  const t = total ? (transfer / total) * len : 0;
  return (
    <svg viewBox="0 0 200 110" className="w-full" role="img" aria-label={`Transfer ${transfer} order, COD ${cod} order`}>
      <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="#eef0f3" strokeWidth="18" strokeLinecap="round" />
      {total > 0 && <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke={COD} strokeWidth="18" strokeLinecap="round" />}
      {t > 0 && <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke={TRANSFER} strokeWidth="18" strokeLinecap="round" strokeDasharray={`${t} ${len}`} />}
    </svg>
  );
}

/** Foto kecil produk (URL Supabase publik, tidak lewat optimizer Next). */
function Thumb({ src }: { src: string }) {
  if (!src) return <span aria-hidden="true" className="h-9 w-9 shrink-0 rounded-lg bg-zinc-100" />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" width={36} height={36} loading="lazy" className="h-9 w-9 shrink-0 rounded-lg bg-zinc-100 object-cover" />;
}

export function OrderInsightsPanel({ d, href }: { d: OrderInsights; href: (r: Range) => string }) {
  const s = d.status;
  const bar: [string, number, string][] = [
    ["Lunas", s.paid, "bg-emerald-500"], ["COD", s.cod, "bg-sky-500"], ["Menunggu", s.pending, "bg-amber-400"], ["Gagal/Refund", s.failed, "bg-rose-500"],
  ];
  const pct = (n: number) => (s.total ? Math.round((n / s.total) * 100) : 0);
  const o = d.overview;
  const rows: [string, string][] = [
    ["Rata-rata order", rupiah(o.avgOrder)], ["Omzet", rupiah(o.revenue)], ["Pembeli baru", String(o.newCustomers)],
    ["Item per order", String(o.itemsPerOrder).replace(".", ",")], ["Sudah ada resi", `${o.shippedPct}%`], ["Belum bayar", `${o.pendingPct}%`],
  ];
  return (
    <aside className="space-y-4" aria-label="Ringkasan order">
      <nav className="flex rounded-lg bg-zinc-100 p-1 text-xs" aria-label="Periode">
        {(Object.keys(RANGES) as Range[]).map((r) => (
          <Link key={r} href={href(r)} aria-current={d.range === r ? "page" : undefined} scroll={false}
            className={`flex-1 rounded-md px-2 py-1.5 text-center transition-colors ${d.range === r ? "bg-white font-medium text-zinc-900 shadow-sm" : "text-zinc-500 hover:text-zinc-800"}`}>{RANGES[r]}</Link>
        ))}
      </nav>

      <section className="rounded-2xl border border-zinc-200 p-4">
        <h2 className="text-sm font-semibold">Penerimaan</h2>
        <div className="relative mx-auto mt-2 max-w-[220px]">
          <Gauge transfer={d.receipt.transfer.orders} cod={d.receipt.cod.orders} />
          <div className="absolute inset-x-0 bottom-0 text-center">
            <div className="text-lg font-semibold tabular-nums">{rupiah(d.receipt.revenue)}</div>
            <div className="text-xs text-zinc-500">{d.receipt.orders} order closing</div>
          </div>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-2 text-xs">
          {([["Transfer", d.receipt.transfer, TRANSFER], ["COD", d.receipt.cod, COD]] as const).map(([l, v, c]) => (
            <div key={l} className="rounded-lg bg-zinc-50 p-2">
              <dt className="flex items-center gap-1.5 text-zinc-500"><span className="h-2 w-2 rounded-full" style={{ background: c }} />{l}</dt>
              <dd className="mt-0.5 font-medium tabular-nums">{rupiah(v.revenue)}</dd>
              <dd className="text-zinc-500">{v.orders} order</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="rounded-2xl border border-zinc-200 p-4">
        <div className="flex items-baseline justify-between"><h2 className="text-sm font-semibold">Status order</h2><span className="text-xs text-zinc-500">{s.total} order</span></div>
        <div className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-zinc-100">
          {bar.map(([l, n, c]) => n > 0 && <div key={l} className={c} style={{ width: `${pct(n)}%` }} title={`${l} ${pct(n)}%`} />)}
        </div>
        <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
          {bar.map(([l, n, c]) => (
            <li key={l} className="flex items-center gap-1.5"><span className={`h-2 w-2 rounded-full ${c}`} /><span className="text-zinc-600">{l}</span><span className="ml-auto font-medium tabular-nums">{pct(n)}%</span></li>
          ))}
        </ul>
      </section>

      <section className="rounded-2xl border border-zinc-200 p-4">
        <h2 className="text-sm font-semibold">Ringkasan</h2>
        <dl className="mt-2 divide-y divide-zinc-100 text-sm">
          {rows.map(([l, v]) => <div key={l} className="flex justify-between py-2"><dt className="text-zinc-500">{l}</dt><dd className="font-medium tabular-nums">{v}</dd></div>)}
        </dl>
      </section>

      <section className="rounded-2xl border border-zinc-200 p-4">
        <h2 className="text-sm font-semibold">Produk terlaris</h2>
        {d.topSellers.length ? (
          <ol className="mt-3 space-y-2.5">
            {d.topSellers.map((t) => (
              <li key={t.name} className="flex items-center gap-3">
                <Thumb src={t.image} />
                <span className="min-w-0 flex-1 truncate text-sm">{t.name}</span>
                <span className="text-xs tabular-nums text-zinc-500">{t.qty} pcs</span>
              </li>
            ))}
          </ol>
        ) : <p className="mt-2 text-sm text-zinc-500">Belum ada penjualan di periode ini.</p>}
      </section>
    </aside>
  );
}
