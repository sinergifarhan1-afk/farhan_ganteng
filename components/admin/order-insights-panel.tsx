import type { OrderInsights, Range } from "@/lib/admin/order-insights";
import { rupiah } from "@/lib/checkout/service";
import { Card, Gauge, MetricList, ProductRank, RangeNav, StackBar } from "./mate";

const TRANSFER = "#101820";
const COD = "#c2361a";

export function OrderInsightsPanel({ d, href }: { d: OrderInsights; href: (r: Range) => string }) {
  const s = d.status;
  const o = d.overview;
  return (
    <aside className="space-y-4" aria-label="Ringkasan order">
      <RangeNav value={d.range} href={href} />
      <Card title="Penerimaan">
        <div className="relative mx-auto mt-2 max-w-[220px]">
          <Gauge a={d.receipt.transfer.orders} b={d.receipt.cod.orders} colors={[TRANSFER, COD]} label={`Transfer ${d.receipt.transfer.orders} order, COD ${d.receipt.cod.orders} order`} />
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
      </Card>
      <Card title="Status order" aside={`${s.total} order`}>
        <StackBar total={s.total} parts={[["Lunas", s.paid, "bg-emerald-500"], ["COD", s.cod, "bg-sky-500"], ["Menunggu", s.pending, "bg-amber-400"], ["Gagal/Refund", s.failed, "bg-rose-500"]]} />
      </Card>
      <Card title="Ringkasan">
        <MetricList rows={[
          ["Rata-rata order", rupiah(o.avgOrder)], ["Omzet", rupiah(o.revenue)], ["Pembeli baru", String(o.newCustomers)],
          ["Item per order", String(o.itemsPerOrder).replace(".", ",")], ["Sudah ada resi", `${o.shippedPct}%`], ["Belum bayar", `${o.pendingPct}%`],
        ]} />
      </Card>
      <Card title="Produk terlaris"><ProductRank items={d.topSellers} unit="pcs" empty="Belum ada penjualan di periode ini." /></Card>
    </aside>
  );
}
