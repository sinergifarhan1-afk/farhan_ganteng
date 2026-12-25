import type { LeadInsights } from "@/lib/admin/lead-insights";
import type { Range } from "@/lib/admin/order-insights";
import { rupiah } from "@/lib/checkout/service";
import { Card, Gauge, MetricList, ProductRank, RangeNav, StackBar } from "./mate";

const LEFT = "#d97706";
const WON = "#059669";

export function LeadInsightsPanel({ d, href }: { d: LeadInsights; href: (r: Range) => string }) {
  const s = d.status;
  const o = d.overview;
  const notBought = s.open + s.contacted;
  return (
    <aside className="space-y-4" aria-label="Ringkasan calon pembeli">
      <RangeNav value={d.range} href={href} />
      <Card title="Keranjang tertinggal">
        <div className="relative mx-auto mt-2 max-w-[220px]">
          <Gauge a={d.value.left} b={d.value.ordered} colors={[LEFT, WON]} label={`Tertinggal ${rupiah(d.value.left)}, jadi beli ${rupiah(d.value.ordered)}`} />
          <div className="absolute inset-x-0 bottom-0 text-center">
            <div className="text-lg font-semibold tabular-nums">{rupiah(d.value.left)}</div>
            <div className="text-xs text-zinc-500">{notBought} orang belum beli</div>
          </div>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-2 text-xs">
          {([["Belum beli", d.value.left, notBought, LEFT], ["Jadi beli", d.value.ordered, s.ordered, WON]] as const).map(([l, v, c, col]) => (
            <div key={l} className="rounded-lg bg-zinc-50 p-2">
              <dt className="flex items-center gap-1.5 text-zinc-500"><span className="h-2 w-2 rounded-full" style={{ background: col }} />{l}</dt>
              <dd className="mt-0.5 font-medium tabular-nums">{rupiah(v)}</dd>
              <dd className="text-zinc-500">{c} orang</dd>
            </div>
          ))}
        </dl>
      </Card>
      <Card title="Tindak lanjut" aside={`${s.total} orang`}>
        <StackBar total={s.total} parts={[["Belum dihubungi", s.open, "bg-amber-400"], ["Sudah dihubungi", s.contacted, "bg-sky-500"], ["Jadi beli", s.ordered, "bg-emerald-500"]]} />
      </Card>
      <Card title="Ringkasan">
        <MetricList rows={[
          ["Rata-rata keranjang", rupiah(o.avgCart)], ["Jadi beli", `${o.recoveredPct}%`], ["Sudah dihubungi", `${o.contactedPct}%`],
          ["Alamat sudah diisi", `${o.addressPct}%`], ["Belum dihubungi > 24 jam", `${o.stale} orang`],
        ]} />
      </Card>
      <Card title="Paling sering ditinggal"><ProductRank items={d.topLeft} unit="pcs" empty="Belum ada keranjang tertinggal di periode ini." /></Card>
    </aside>
  );
}
