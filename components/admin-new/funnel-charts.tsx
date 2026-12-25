/** Grafik server-side untuk halaman Perilaku Pengunjung (tanpa library). Tooltip lewat <title> dan label teks. */
import type { DayPoint } from "@/lib/track/funnel";

const ACCENT = "#4f46e5";
const dayFmt = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" });
export const dayLabel = (day: string) => dayFmt.format(new Date(day));
const num = (n: number) => n.toLocaleString("id-ID");

/** Garis kecil di samping angka ringkasan. */
export function Sparkline({ values, label }: { values: number[]; label: string }) {
  const W = 120, H = 28;
  const max = Math.max(1, ...values);
  const x = (i: number) => (values.length > 1 ? (i / (values.length - 1)) * W : W / 2);
  const y = (v: number) => H - 3 - (Math.max(0, v) / max) * (H - 6);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-7 w-full" preserveAspectRatio="none" role="img" aria-label={label}>
      <path d={values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ")} fill="none" stroke="#94a3b8" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Corong: satu batang per tahap, dengan jumlah yang berhenti sebelum tahap berikutnya. */
export function FunnelBars({ steps }: { steps: { key: string; label: string; visitors: number }[] }) {
  const first = steps[0]?.visitors ?? 0;
  const lost = steps.map((s, i) => (i < steps.length - 1 ? s.visitors - steps[i + 1].visitors : 0));
  const worst = Math.max(...lost);
  return (
    <ol className="space-y-1.5 text-[13px]">
      {steps.map((s, i) => (
        <li key={s.key}>
          <div className="grid grid-cols-[1fr_auto] items-center gap-x-3.5 gap-y-1 sm:grid-cols-[150px_minmax(0,1fr)_120px]">
            <span className="font-semibold">{s.label}</span>
            <span className="text-right tabular-nums sm:order-last">
              <b>{num(s.visitors)}</b> <span className="text-zinc-500">{first ? `${Math.round((s.visitors / first) * 100)}%` : "-"}</span>
            </span>
            <span aria-hidden="true" className="col-span-2 block h-[30px] rounded-r bg-zinc-100 sm:col-span-1">
              <span className="block h-full rounded-r bg-accent" style={{ width: `${first ? (s.visitors / first) * 100 : 0}%`, minWidth: s.visitors ? 3 : 0 }} />
            </span>
          </div>
          {lost[i] > 0 && (
            <p className={`mt-1 text-xs sm:pl-[164px] ${lost[i] === worst ? "font-semibold text-red-700" : "text-zinc-500"}`}>
              {num(lost[i])} berhenti di sini ({Math.round((lost[i] / s.visitors) * 100)}%){lost[i] === worst && ", penurunan terbesar"}
            </p>
          )}
        </li>
      ))}
    </ol>
  );
}

export const TREND = [
  { key: "view", label: "Lihat produk" },
  { key: "cart", label: "Keranjang" },
  { key: "checkout_page", label: "Checkout" },
  { key: "purchase", label: "Beli" },
] as const;

/** Tren harian: satu grafik kecil per tahap, % pengunjung hari itu yang sampai ke tahap tersebut. */
export function TrendCharts({ series }: { series: DayPoint[] }) {
  const W = 240, H = 84, B = 74, L = 8;
  const x = (i: number) => (series.length > 1 ? L + (i / (series.length - 1)) * (W - 2 * L) : W / 2);
  const last = series.length - 1;
  if (last < 0) return <p className="text-[13px] text-zinc-500">Belum ada kunjungan di periode ini.</p>;
  return (
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
      {TREND.map((t) => {
        const rates = series.map((p) => (p.visit ? (p[t.key] / p.visit) * 100 : 0));
        const max = Math.max(10, Math.ceil(Math.max(...rates) / 10) * 10);
        const y = (v: number) => B - (v / max) * (B - 8);
        const step = (W - 2 * L) / Math.max(1, last);
        return (
          <div key={t.key}>
            <div className="flex justify-between gap-2 text-[13px]"><b>{t.label}</b><span className="text-zinc-500 tabular-nums">hari terakhir {Math.round(rates[last])}%</span></div>
            <svg viewBox={`0 0 ${W} ${H}`} className="mt-1.5 block w-full" role="img" aria-label={`Tren harian ${t.label}, hari terakhir ${Math.round(rates[last])}% pengunjung`}>
              <path d={`M0 ${B}H${W}`} stroke="#e2e8f0" fill="none" />
              <path d={rates.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ")} stroke={ACCENT} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" fill="none" />
              <circle cx={x(last)} cy={y(rates[last])} r="4" fill={ACCENT} stroke="#fff" strokeWidth="2" />
              {series.map((p, i) => (
                <rect key={p.day} x={x(i) - step / 2} y="0" width={step} height={H} fill="transparent">
                  <title>{`${dayLabel(p.day)}: ${num(p[t.key])} dari ${num(p.visit)} pengunjung (${Math.round(rates[i])}%)`}</title>
                </rect>
              ))}
            </svg>
            <div className="flex justify-between gap-2 text-[11px] text-zinc-500 tabular-nums">
              <span>{dayLabel(series[0].day)}</span><span>skala 0 sampai {max}%</span>{last > 0 && <span>{dayLabel(series[last].day)}</span>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
