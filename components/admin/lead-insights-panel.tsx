import type { LeadInsights } from "@/lib/admin/lead-insights";
import type { Range } from "@/lib/admin/order-insights";
import { rupiah } from "@/lib/checkout/service";
import { Card, MetricList, ProductRank, RangeNav, StackBar } from "./mate";

export function LeadInsightsPanel({ d, href }: { d: LeadInsights; href: (r: Range) => string }) {
  const s = d.status;
  const o = d.overview;
  return (
    <aside className="min-w-0 space-y-5" aria-label="Ringkasan calon pembeli">
      <RangeNav value={d.range} href={href} />
      <Card title="Keranjang tertinggal">
        <div className="mt-3 text-[32px] leading-none font-bold tracking-[-.02em] tabular-nums">{rupiah(d.value.left)}</div>
        <p className="mt-2 text-[13px] text-zinc-500">dari {s.open + s.contacted} orang yang belum beli. {s.ordered} orang sudah jadi beli, senilai {rupiah(d.value.ordered)}.</p>
        <MetricList rows={[
          ["Rata-rata keranjang", rupiah(o.avgCart)], ["Jadi beli", `${o.recoveredPct}%`], ["Sudah dihubungi", `${o.contactedPct}%`],
          ["Alamat sudah diisi", `${o.addressPct}%`], ["Belum dihubungi > 24 jam", `${o.stale} orang`],
        ]} />
      </Card>
      <Card title="Tindak lanjut" aside={`${s.total} orang`}>
        <StackBar total={s.total} parts={[["Belum dihubungi", s.open, "bg-amber-500"], ["Sudah dihubungi", s.contacted, "bg-blue-500"], ["Jadi beli", s.ordered, "bg-emerald-500"]]} />
      </Card>
      <Card title="Paling sering ditinggal"><ProductRank items={d.topLeft} unit="pcs" empty="Belum ada keranjang tertinggal di periode ini." /></Card>
    </aside>
  );
}
