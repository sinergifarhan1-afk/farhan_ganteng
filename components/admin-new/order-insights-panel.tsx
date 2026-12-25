import type { OrderInsights, Range } from "@/lib/admin/order-insights";
import { rupiah } from "@/lib/checkout/service";
import { MetricList, ProductRank, RangeNav, SplitBar, StackBar } from "./mate";

export function OrderInsightsPanel({ d, href }: { d: OrderInsights; href: (r: Range) => string }) {
  const s = d.status;
  const o = d.overview;
  const { transfer, cod } = d.receipt;
  return (
    <section className="card" aria-labelledby="ringkasan-order">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id="ringkasan-order" className="text-sm font-bold">Penerimaan</h2>
        <RangeNav value={d.range} href={href} />
      </div>
      <div className="grid gap-x-10 gap-y-6 *:min-w-0 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-6">
          <div>
            <div className="text-[clamp(30px,5vw,44px)] leading-none font-bold tracking-[-.03em] tabular-nums">{rupiah(d.receipt.revenue)}</div>
            <p className="mt-2 mb-4 text-[13px] text-zinc-500">dari {d.receipt.orders} order lunas dan COD</p>
            <SplitBar a={transfer.revenue} b={cod.revenue} label={`Transfer ${rupiah(transfer.revenue)}, COD ${rupiah(cod.revenue)}`} />
            <dl className="mt-2.5 flex flex-wrap gap-x-6 gap-y-1.5 text-[13px]">
              {([["Transfer", transfer, "bg-accent"], ["COD", cod, "bg-zinc-400"]] as const).map(([l, v, c]) => (
                <div key={l} className="flex items-center gap-2"><span aria-hidden="true" className={`h-2.5 w-2.5 rounded-[3px] ${c}`} /><dt className="text-zinc-500">{l}</dt><dd className="font-semibold tabular-nums">{rupiah(v.revenue)} <span className="font-normal text-zinc-500">({v.orders} order)</span></dd></div>
              ))}
            </dl>
          </div>
          <div>
            <div className="flex items-baseline justify-between"><h3 className="text-xs font-semibold text-zinc-500">Status order</h3><span className="text-xs text-zinc-500">{s.total} order</span></div>
            <StackBar total={s.total} parts={[["Lunas", s.paid, "bg-emerald-500"], ["COD", s.cod, "bg-blue-500"], ["Menunggu", s.pending, "bg-amber-500"], ["Gagal/Refund", s.failed, "bg-red-500"]]} />
          </div>
        </div>
        <div className="grid min-w-0 content-start gap-6 *:min-w-0 sm:grid-cols-2 lg:grid-cols-1">
          <div><h3 className="text-xs font-semibold text-zinc-500">Produk terlaris</h3><ProductRank items={d.topSellers} unit="pcs" empty="Belum ada penjualan di periode ini." /></div>
          <MetricList rows={[
            ["Rata-rata order", rupiah(o.avgOrder)], ["Pembeli baru", String(o.newCustomers)], ["Item per order", String(o.itemsPerOrder).replace(".", ",")],
            ["Sudah ada resi", `${o.shippedPct}%`], ["Belum bayar", `${o.pendingPct}%`],
          ]} />
        </div>
      </div>
    </section>
  );
}
