/**
 * Dasbor corong pengunjung (halaman Admin → Perilaku Pengunjung).
 * Corong kumulatif: tiap tahap = pengunjung yang sampai MINIMAL ke tahap itu (tahap terjauh per pengunjung),
 * jadi angkanya selalu menurun. Jendela = N hari terakhir sampai `now`; deret harian memakai tanggal WIB.
 */
import type { Db } from "@/lib/db/sql";
import { andNotInternal } from "./internal";
import { ensureTrackTables } from "./schema";
import { SOURCE_SQL, STAGE_SQL, STAGES, type Stage } from "./report";

const DAY = 86400_000;
const WIB = 7 * 3600_000;
const n = (v: unknown) => Number(v ?? 0);
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 1000) / 10 : 0);

export interface FunnelKpi { visitors: number; buyers: number; checkout: number; conversion: number; abandon: number }
export type DayPoint = { day: string } & Record<Stage, number>;
export interface SourcePerf { source: string; visitors: number; checkout: number; buyers: number; conversion: number }
export interface FunnelDashboard {
  days: number;
  funnel: { key: Stage; label: string; visitors: number }[];
  kpi: FunnelKpi;
  prev: FunnelKpi;
  farthest: Record<Stage, number>;
  series: DayPoint[];
  sources: SourcePerf[];
}

/** Jumlah pengunjung per tahap terjauh (0..5) dalam rentang waktu. */
async function farthestCounts(db: Db, site: string, from: Date, to: Date): Promise<number[]> {
  const rows = await db.query<{ st: number; c: string }>(
    `select st, count(*) c from (
       select visitor_id, max(${STAGE_SQL}) st from visitor_events
        where store_id = $1 and created_at >= $2 and created_at < $3${andNotInternal(site)} group by visitor_id
     ) x group by st`, [site, from.toISOString(), to.toISOString()]);
  const out = [0, 0, 0, 0, 0, 0];
  for (const r of rows) out[Math.max(0, Math.min(5, n(r.st)))] = n(r.c);
  return out;
}

const reached = (far: number[]) => far.map((_, i) => far.slice(i).reduce((a, b) => a + b, 0));
function kpiOf(far: number[]): FunnelKpi {
  const r = reached(far);
  return { visitors: r[0], buyers: r[5], checkout: r[3], conversion: pct(r[5], r[0]), abandon: pct(far[3], r[3]) };
}
const wibDay = (t: number) => new Date(t + WIB).toISOString().slice(0, 10);

export async function funnelDashboard(db: Db, site: string, days: number, now: Date = new Date()): Promise<FunnelDashboard> {
  await ensureTrackTables(db);
  const d = Math.max(1, Math.min(365, Math.floor(days)));
  const to = new Date(now.getTime() + 1);
  const from = new Date(now.getTime() - d * DAY);
  const prevFrom = new Date(now.getTime() - 2 * d * DAY);

  // Berurutan, bukan Promise.all: satu koneksi pooler.
  const far = await farthestCounts(db, site, from, to);
  const prevFar = await farthestCounts(db, site, prevFrom, from);
  const r = reached(far);

  // Deret harian (minimal 7 titik agar grafik terbaca), per hari WIB: tahap terjauh pengunjung pada hari itu.
  const pts = Math.max(7, Math.min(d, 90));
  const lastDay = Math.floor((now.getTime() + WIB) / DAY) * DAY - WIB; // 00:00 WIB hari ini
  const seriesFrom = new Date(lastDay - (pts - 1) * DAY);
  const rows = await db.query<{ day: string; st: number; c: string }>(
    `select to_char(day, 'YYYY-MM-DD') as day, st, count(*) c from (
       select visitor_id, ((created_at at time zone 'Asia/Jakarta')::date) as day, max(${STAGE_SQL}) st
         from visitor_events where store_id = $1 and created_at >= $2 and created_at < $3${andNotInternal(site)} group by 1, 2
     ) x group by 1, 2`, [site, seriesFrom.toISOString(), to.toISOString()]);
  const byDay = new Map<string, number[]>();
  for (const row of rows) {
    const a = byDay.get(row.day) ?? [0, 0, 0, 0, 0, 0];
    a[Math.max(0, Math.min(5, n(row.st)))] += n(row.c);
    byDay.set(row.day, a);
  }
  const series: DayPoint[] = [];
  for (let i = 0; i < pts; i++) {
    const day = wibDay(seriesFrom.getTime() + i * DAY);
    const rr = reached(byDay.get(day) ?? [0, 0, 0, 0, 0, 0]);
    series.push({ day, ...Object.fromEntries(STAGES.map((s, k) => [s.key, rr[k]])) } as DayPoint);
  }

  const src = await db.query<{ source: string; visitors: string; checkout: string; buyers: string }>(
    `select source, count(*) visitors, count(*) filter (where st >= 3) checkout, count(*) filter (where st = 5) buyers from (
       select visitor_id, (array_agg(${SOURCE_SQL} order by created_at, id))[1] as source, max(${STAGE_SQL}) st
         from visitor_events where store_id = $1 and created_at >= $2 and created_at < $3${andNotInternal(site)} group by visitor_id
     ) x group by source order by count(*) desc, source limit 8`, [site, from.toISOString(), to.toISOString()]);

  return {
    days: d,
    funnel: STAGES.map((s, i) => ({ key: s.key, label: s.label, visitors: r[i] })),
    kpi: kpiOf(far),
    prev: kpiOf(prevFar),
    farthest: Object.fromEntries(STAGES.map((s, i) => [s.key, far[i]])) as Record<Stage, number>,
    series,
    sources: src.map((s) => ({ source: s.source, visitors: n(s.visitors), checkout: n(s.checkout), buyers: n(s.buyers), conversion: pct(n(s.buyers), n(s.visitors)) })),
  };
}
