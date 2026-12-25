/** Grafik SVG server-side untuk halaman Perilaku Pengunjung (tanpa library). Tooltip lewat <title> + label teks. */
import type { DayPoint } from "@/lib/track/funnel";

/** Garis kecil di kartu KPI. */
export function Sparkline({ values, tone = "#257de0", label }: { values: number[]; tone?: string; label: string }) {
  const W = 120, H = 36;
  const max = Math.max(1, ...values), min = Math.min(0, ...values);
  const x = (i: number) => (values.length > 1 ? (i / (values.length - 1)) * W : W / 2);
  const y = (v: number) => H - 3 - ((v - min) / (max - min || 1)) * (H - 6);
  const line = values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-9 w-full" preserveAspectRatio="none" role="img" aria-label={label}>
      <path d={`${line} L${W} ${H} L0 ${H} Z`} fill={tone} opacity="0.12" />
      <path d={line} fill="none" stroke={tone} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Corong: batang per tahap + area penghubung yang menyempit ke tahap berikutnya. */
export function FunnelBars({ steps }: { steps: { label: string; visitors: number }[] }) {
  const W = 600, H = 170, col = W / steps.length, bw = 34;
  const max = Math.max(1, steps[0]?.visitors ?? 1);
  const h = (v: number) => Math.max(v ? 3 : 0, (v / max) * (H - 10));
  const top = (v: number) => H - h(v);
  const area = steps.map((s, i) => `${i ? "L" : "M"}${(i * col + col / 2).toFixed(1)} ${top(s.visitors).toFixed(1)}`).join(" ");
  const last = (steps.length - 1) * col + col / 2;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-44 w-full" preserveAspectRatio="none" role="img"
      aria-label={steps.map((s) => `${s.label} ${s.visitors}`).join(", ")}>
      <path d={`${area} L${last} ${H} L${col / 2} ${H} Z`} fill="#257de0" opacity="0.1" />
      {steps.map((s, i) => (
        <rect key={s.label} x={i * col + col / 2 - bw / 2} y={top(s.visitors)} width={bw} height={h(s.visitors)} rx="4" fill="#257de0" opacity={1 - i * 0.12}>
          <title>{`${s.label}: ${s.visitors.toLocaleString("id-ID")} pengunjung`}</title>
        </rect>
      ))}
    </svg>
  );
}

export const TREND = [
  { key: "view", label: "Lihat produk", color: "#257de0" },
  { key: "cart", label: "Keranjang", color: "#f47230" },
  { key: "checkout_page", label: "Checkout", color: "#00b894" },
  { key: "purchase", label: "Beli", color: "#6a4ce2" },
] as const;

/** Tren harian: % pengunjung hari itu yang sampai ke tiap tahap. Satu sumbu (persen). */
export function TrendChart({ series }: { series: DayPoint[] }) {
  const W = 600, H = 200, L = 34, B = 22, T = 8;
  const rate = (p: DayPoint, k: (typeof TREND)[number]["key"]) => (p.visit ? (p[k] / p.visit) * 100 : 0);
  const max = Math.max(10, Math.ceil(Math.max(...series.flatMap((p) => TREND.map((t) => rate(p, t.key)))) / 10) * 10);
  const x = (i: number) => L + (series.length > 1 ? (i / (series.length - 1)) * (W - L - 8) : 0);
  const y = (v: number) => T + (1 - v / max) * (H - T - B);
  const ticks = [0, max / 2, max];
  const fmt = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" });
  const every = Math.ceil(series.length / 7);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-56 w-full" role="img" aria-label="Tren persentase pengunjung per tahap per hari">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={L} x2={W - 8} y1={y(t)} y2={y(t)} stroke="#e4e4e7" strokeWidth="1" />
          <text x={L - 6} y={y(t) + 3} textAnchor="end" fontSize="10" fill="#71717a">{Math.round(t)}%</text>
        </g>
      ))}
      {series.map((p, i) => i % every === 0 && (
        <text key={p.day} x={x(i)} y={H - 6} textAnchor="middle" fontSize="10" fill="#71717a">{fmt.format(new Date(p.day))}</text>
      ))}
      {TREND.map((t) => (
        <path key={t.key} fill="none" stroke={t.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"
          d={series.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(rate(p, t.key)).toFixed(1)}`).join(" ")} />
      ))}
      {series.map((p, i) => (
        <g key={p.day}>
          {TREND.map((t) => <circle key={t.key} cx={x(i)} cy={y(rate(p, t.key))} r="2.5" fill={t.color} stroke="#fff" strokeWidth="1" />)}
          <rect x={x(i) - 10} y={T} width="20" height={H - T - B} fill="transparent">
            <title>{`${fmt.format(new Date(p.day))} · ${p.visit} pengunjung\n${TREND.map((t) => `${t.label}: ${p[t.key]} (${Math.round(rate(p, t.key))}%)`).join("\n")}`}</title>
          </rect>
        </g>
      ))}
    </svg>
  );
}
