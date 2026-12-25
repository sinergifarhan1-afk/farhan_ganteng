import Link from "next/link";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin/session";
import { db } from "@/lib/db/server";
import { currentStore } from "@/lib/store/site";
import { behaviorReport, isStage, STAGES, visitorJourney, visitorList, type Stage } from "@/lib/track/report";
import { funnelDashboard, type FunnelKpi } from "@/lib/track/funnel";
import { FunnelBars, Sparkline, TREND, TrendChart } from "@/components/admin/funnel-charts";
import NewPage from "@/components/admin-new/pages/perilaku";

const RANGES = [[1, "Hari ini"], [7, "7 hari"], [30, "30 hari"], [90, "90 hari"]] as const;
const STAGE_LABEL = Object.fromEntries(STAGES.map((s) => [s.key, s.label])) as Record<Stage, string>;
const STAGE_TONE: Record<Stage, string> = {
  visit: "bg-zinc-100 text-zinc-700", view: "bg-sky-50 text-sky-800", cart: "bg-amber-50 text-amber-800",
  checkout_page: "bg-orange-50 text-orange-800", order: "bg-violet-50 text-violet-800", purchase: "bg-emerald-50 text-emerald-800",
};

const fmt = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
const time = (iso: string) => fmt.format(new Date(iso));
const rp = (n: number) => "Rp" + Math.round(n).toLocaleString("id-ID");
/** Alamat halaman yang mudah dibaca, mis. "/checkout" atau "#/p/serum". */
function shortUrl(u: string) {
  try { const x = new URL(u); return (x.pathname + x.hash).slice(0, 80) || "/"; } catch { return u.slice(0, 80); }
}
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "-");

function Box({ title, children, hint, aside, className = "" }: { title: string; children: React.ReactNode; hint?: string; aside?: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-zinc-200 bg-white p-5 ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div><h2 className="text-sm font-semibold">{title}</h2>{hint && <p className="mt-0.5 text-xs text-zinc-500">{hint}</p>}</div>
        {aside}
      </div>
      <div className="mt-3">{children}</div>
    </section>
  );
}

/** Kartu KPI: angka, perbandingan dengan periode sebelumnya, dan garis tren harian. */
function Kpi({ label, value, now, prev, unit = "", invert = false, series, tone }: { label: string; value: string; now: number; prev: number; unit?: string; invert?: boolean; series: number[]; tone: string }) {
  const diff = Math.round((now - prev) * 10) / 10;
  const good = invert ? diff < 0 : diff > 0;
  const sign = diff > 0 ? "▲" : diff < 0 ? "▼" : "•";
  return (
    <div className="rounded-2xl border border-zinc-200 p-4">
      <div className="text-xs font-medium text-zinc-500">{label}</div>
      <div className="mt-1 text-2xl font-semibold tabular-nums">{value}</div>
      <div className={`mt-0.5 text-xs ${diff === 0 ? "text-zinc-500" : good ? "text-emerald-600" : "text-rose-600"}`}>
        <span aria-hidden="true">{sign}</span> {diff > 0 ? "+" : ""}{diff.toLocaleString("id-ID")}{unit} <span className="text-zinc-400">vs periode sebelumnya</span>
      </div>
      <div className="mt-2"><Sparkline values={series} tone={tone} label={`Tren harian ${label}`} /></div>
    </div>
  );
}

function Bars({ rows }: { rows: { label: string; value: number; sub?: string }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length) return <p className="text-sm text-zinc-500">Belum ada data.</p>;
  return (
    <ul className="space-y-1.5 text-sm">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3">
          <div className="min-w-0">
            <div className="truncate">{r.label}</div>
            <div className="mt-0.5 h-1.5 rounded bg-zinc-100"><div className="h-1.5 rounded bg-[#257de0]" style={{ width: `${(r.value / max) * 100}%` }} /></div>
          </div>
          <div className="text-right tabular-nums">{r.value.toLocaleString("id-ID")}{r.sub && <span className="block text-xs text-zinc-500">{r.sub}</span>}</div>
        </li>
      ))}
    </ul>
  );
}

function href(p: { days: number; stage?: string; vid?: string }) {
  const q = new URLSearchParams({ hari: String(p.days) });
  if (p.stage) q.set("tahap", p.stage);
  if (p.vid) q.set("pengunjung", p.vid);
  return `/admin/perilaku?${q}`;
}

export default async function BehaviorPage({ searchParams }: { searchParams: Promise<{ hari?: string; tahap?: string; pengunjung?: string }> }) {
  if (currentStore().newAdmin) return <NewPage searchParams={searchParams} />;
  await connection();
  await requireAdmin("analytics");
  const sp = await searchParams;
  const days = RANGES.some(([d]) => String(d) === sp.hari) ? Number(sp.hari) : 7;
  const stage = isStage(sp.tahap) ? sp.tahap : "";
  const vid = (sp.pengunjung ?? "").slice(0, 64);
  const conn = db();
  const site = currentStore().id;
  // Berurutan, bukan Promise.all: seluruh situs berbagi satu koneksi database lewat pooler.
  const r = await behaviorReport(conn, site, days);
  const visitors = await visitorList(conn, site, days, stage);
  const journey = vid ? await visitorJourney(conn, site, vid) : [];
  const f = await funnelDashboard(conn, site, days);
  const k: FunnelKpi = f.kpi;
  const steps = f.funnel;
  const drops = steps.slice(1).map((s, i) => ({ from: steps[i], to: s, lost: steps[i].visitors - s.visitors, rate: steps[i].visitors ? Math.round(((steps[i].visitors - s.visitors) / steps[i].visitors) * 100) : 0 }));
  const worst = drops.reduce((m, d) => (d.lost > m.lost ? d : m), drops[0]);
  const bestSource = [...f.sources].filter((s) => s.visitors >= 5).sort((a, b) => b.conversion - a.conversion)[0];
  const leaky = r.products.filter((p) => p.views >= 5).sort((a, b) => a.cart / a.views - b.cart / b.views)[0];
  const SAVE: Partial<Record<Stage, string>> = {
    view: "Perjelas tombol & banner ke produk di halaman depan.",
    cart: "Tonjolkan manfaat, ulasan, dan harga coret di halaman produk.",
    checkout_page: "Ingatkan isi keranjang; buat tombol checkout lebih menonjol.",
    order: "Sederhanakan form checkout; follow up lewat Calon Pembeli.",
    purchase: "Tagih pembayaran yang menunggu; dorong pilihan COD.",
  };
  const farMax = Math.max(1, ...Object.values(f.farthest));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Perilaku Pengunjung</h1>
          <p className="mt-1 max-w-2xl text-sm text-zinc-500">
            Corong belanja toko dari kunjungan sampai pembelian. Event yang sama juga dikirim ke semua Pixel Meta dan TikTok (atur di Pengaturan Checkout → Tracking).
          </p>
        </div>
        <nav className="flex rounded-lg bg-zinc-100 p-1 text-xs" aria-label="Periode">
          {RANGES.map(([d, label]) => (
            <Link key={d} href={href({ days: d, stage })} aria-current={d === days ? "page" : undefined}
              className={`rounded-md px-3 py-1.5 transition-colors ${d === days ? "bg-white font-medium text-zinc-900 shadow-sm" : "text-zinc-500 hover:text-zinc-800"}`}>{label}</Link>
          ))}
        </nav>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <Kpi label="Konversi" value={`${k.conversion.toLocaleString("id-ID")}%`} now={k.conversion} prev={f.prev.conversion} unit=" poin" tone="#257de0"
          series={f.series.map((p) => (p.visit ? (p.purchase / p.visit) * 100 : 0))} />
        <Kpi label="Pembeli" value={k.buyers.toLocaleString("id-ID")} now={k.buyers} prev={f.prev.buyers} tone="#00b894" series={f.series.map((p) => p.purchase)} />
        <Kpi label="Pengunjung" value={k.visitors.toLocaleString("id-ID")} now={k.visitors} prev={f.prev.visitors} tone="#257de0" series={f.series.map((p) => p.visit)} />
        <Kpi label="Masuk checkout" value={k.checkout.toLocaleString("id-ID")} now={k.checkout} prev={f.prev.checkout} tone="#6a4ce2" series={f.series.map((p) => p.checkout_page)} />
        <Kpi label="Tinggalkan checkout" value={`${k.abandon.toLocaleString("id-ID")}%`} now={k.abandon} prev={f.prev.abandon} unit=" poin" invert tone="#ec4647"
          series={f.series.map((p) => (p.checkout_page ? ((p.checkout_page - p.order) / p.checkout_page) * 100 : 0))} />
      </div>

      {vid && (
        <Box title={`Perjalanan pengunjung ${vid}`} hint="Urutan event dari yang paling awal. Waktu dalam WIB." aside={<Link className="btn-2 text-xs" href={href({ days, stage })}>Tutup</Link>}>
          {!journey.length ? <p className="text-sm text-zinc-500">Tidak ada data untuk pengunjung ini.</p> : (
            <ol className="relative ml-1.5 space-y-2 border-l border-zinc-200 pl-4 text-sm">
              {journey.map((e, i) => (
                <li key={i} className="relative">
                  <span className="absolute -left-[22px] top-1.5 h-3 w-3 rounded-full border-2 border-white bg-[#257de0]" />
                  <span className="mr-2 text-xs tabular-nums text-zinc-500">{time(e.at)}</span>
                  <b>{e.label}</b>
                  {e.event === "PageView" && <span className="text-zinc-500"> · {shortUrl(e.url)}</span>}
                  {e.product && <> · {e.product}</>}
                  {e.category && <> · {e.category}</>}
                  {e.search && <> · “{e.search}”</>}
                  {typeof e.detail._variant === "string" && <> · varian {e.detail._variant}</>}
                  {typeof e.detail._code === "string" && <> · kode {e.detail._code}</>}
                  {typeof e.detail.payment_method === "string" && <> · {e.detail.payment_method}</>}
                  {typeof e.detail._order === "string" && <> · pesanan {e.detail._order}</>}
                  {typeof e.detail._source === "string" && e.detail._source && <span className="text-zinc-500"> ({e.detail._source})</span>}
                  {e.value != null && e.value > 0 && <span className="text-zinc-500"> · {rp(e.value)}</span>}
                </li>
              ))}
            </ol>
          )}
        </Box>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Box title="Corong belanja" hint="Pengunjung yang sampai minimal ke tiap tahap. Pengunjung landing page bisa langsung ke checkout.">
          <div className="grid" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
            {steps.map((s, i) => (
              <div key={s.key} className={`px-2 ${i ? "border-l border-zinc-100" : ""}`}>
                <div className="truncate text-[11px] font-medium text-zinc-500">{i + 1}. {s.label}</div>
                <div className="mt-0.5 text-lg font-semibold tabular-nums">{s.visitors.toLocaleString("id-ID")}</div>
                <div className="text-[11px] text-zinc-500">{pct(s.visitors, steps[0].visitors)}</div>
              </div>
            ))}
          </div>
          <FunnelBars steps={steps} />
          <dl className="mt-2 grid gap-3 border-t border-zinc-100 pt-3 text-xs sm:grid-cols-4">
            <div><dt className="text-zinc-500">Konversi keseluruhan</dt><dd className="mt-0.5 text-base font-semibold text-[#257de0] tabular-nums">{k.conversion.toLocaleString("id-ID")}%</dd></div>
            <div><dt className="text-zinc-500">Total berhenti</dt><dd className="mt-0.5 text-base font-semibold tabular-nums">{(steps[0].visitors - k.buyers).toLocaleString("id-ID")}</dd></div>
            <div><dt className="text-zinc-500">Penurunan terbesar</dt><dd className="mt-0.5 font-medium text-rose-600">{worst && worst.lost > 0 ? `${worst.from.label} → ${worst.to.label} (${worst.lost.toLocaleString("id-ID")})` : "-"}</dd></div>
            <div><dt className="text-zinc-500">Yang bisa diperbaiki</dt><dd className="mt-0.5">{worst && worst.lost > 0 ? SAVE[worst.to.key] : "-"}</dd></div>
          </dl>
        </Box>

        <Box title="Kinerja per sumber" hint="Sumber pertama tiap pengunjung (utm_source atau situs asal).">
          {!f.sources.length ? <p className="text-sm text-zinc-500">Belum ada data.</p> : (
            <table className="w-full text-sm">
              <thead className="text-left text-[11px] text-zinc-500"><tr><th className="pb-2 font-medium">Sumber</th><th className="pb-2 text-right font-medium">Pengunjung</th><th className="pb-2 text-right font-medium">Beli</th><th className="w-20 pb-2 text-right font-medium">Konversi</th></tr></thead>
              <tbody>
                {f.sources.map((s) => (
                  <tr key={s.source} className="border-t border-zinc-100 tabular-nums">
                    <td className="max-w-[8rem] truncate py-2 pr-2">{s.source}</td>
                    <td className="py-2 text-right">{s.visitors.toLocaleString("id-ID")}</td>
                    <td className="py-2 text-right">{s.buyers}</td>
                    <td className="py-2 pl-2 text-right">
                      <div className="font-medium">{s.conversion.toLocaleString("id-ID")}%</div>
                      <div className="mt-1 h-1 rounded bg-zinc-100"><div className="h-1 rounded bg-[#00b894]" style={{ width: `${Math.min(100, s.conversion * 4)}%` }} /></div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Box>
      </div>

      <div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <Box title="Tren corong" hint="% pengunjung tiap hari yang sampai ke tahap itu (WIB). Arahkan kursor untuk angka.">
          <ul className="mb-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-600">
            {TREND.map((t) => <li key={t.key} className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded" style={{ background: t.color }} />{t.label}</li>)}
          </ul>
          <TrendChart series={f.series} />
          <details className="mt-1 text-xs">
            <summary className="cursor-pointer text-zinc-500 hover:text-zinc-800">Lihat tabel</summary>
            <div className="mt-2 max-h-56 overflow-auto">
              <table className="w-full tabular-nums">
                <thead className="text-left text-zinc-500"><tr><th className="py-1">Tanggal</th><th className="text-right">Pengunjung</th>{TREND.map((t) => <th key={t.key} className="text-right">{t.label}</th>)}</tr></thead>
                <tbody>{f.series.map((p) => <tr key={p.day} className="border-t border-zinc-100"><td className="py-1">{p.day}</td><td className="text-right">{p.visit}</td>{TREND.map((t) => <td key={t.key} className="text-right">{p[t.key]}</td>)}</tr>)}</tbody>
              </table>
            </div>
          </details>
        </Box>

        <Box title="Temuan" hint="Dihitung otomatis dari data periode ini.">
          <ul className="space-y-3 text-sm">
            {worst && worst.lost > 0 && (
              <li className="rounded-xl bg-rose-50 p-3"><div className="font-medium text-rose-800">Penurunan terbesar</div>
                <div className="mt-0.5 text-xs text-rose-900/80">{worst.rate}% pengunjung berhenti antara {worst.from.label.toLowerCase()} dan {worst.to.label.toLowerCase()}.</div>
                <Link href={href({ days, stage: worst.from.key })} className="mt-1 inline-block text-xs font-medium text-rose-800 underline">Lihat pengunjungnya</Link></li>
            )}
            {bestSource && (
              <li className="rounded-xl bg-emerald-50 p-3"><div className="font-medium text-emerald-800">Sumber terbaik</div>
                <div className="mt-0.5 text-xs text-emerald-900/80">{bestSource.source}: konversi {bestSource.conversion.toLocaleString("id-ID")}% dari {bestSource.visitors} pengunjung.</div></li>
            )}
            {leaky && (
              <li className="rounded-xl bg-amber-50 p-3"><div className="font-medium text-amber-800">Banyak dilihat, jarang dibeli</div>
                <div className="mt-0.5 text-xs text-amber-900/80">{leaky.name}: {leaky.views} pengunjung melihat, {leaky.cart} masuk keranjang ({pct(leaky.cart, leaky.views)}).</div></li>
            )}
            {!(worst && worst.lost > 0) && !bestSource && !leaky && <li className="text-zinc-500">Belum cukup data.</li>}
          </ul>
        </Box>

        <Box title="Berhenti di tahap" hint="Tahap terjauh tiap pengunjung. Klik untuk melihat orangnya.">
          <ul className="space-y-2.5 text-sm">
            {STAGES.map((s) => (
              <li key={s.key}>
                <Link href={href({ days, stage: s.key })} className="block rounded-lg px-1 py-0.5 hover:bg-zinc-50">
                  <div className="flex justify-between text-xs"><span className="text-zinc-600">{s.label}</span><span className="font-medium tabular-nums">{f.farthest[s.key].toLocaleString("id-ID")}</span></div>
                  <div className="mt-1 h-1.5 rounded bg-zinc-100"><div className={`h-1.5 rounded ${s.key === "purchase" ? "bg-[#00b894]" : "bg-[#257de0]"}`} style={{ width: `${(f.farthest[s.key] / farMax) * 100}%` }} /></div>
                </Link>
              </li>
            ))}
          </ul>
        </Box>
      </div>

      <Box title="Produk paling diminati" hint="Pengunjung unik. Tertarik = 15 detik di halaman produk, pilih varian, atau buka pilihan beli.">
        {!r.products.length ? <p className="text-sm text-zinc-500">Belum ada data.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-zinc-600"><tr><th className="py-2">Produk</th><th className="text-right">Lihat</th><th className="text-right">Tertarik</th><th className="text-right">Baca ulasan</th><th className="text-right">Keranjang</th><th className="text-right">Lihat → keranjang</th></tr></thead>
              <tbody>
                {r.products.map((p) => (
                  <tr key={p.slug} className="border-t border-zinc-100 tabular-nums">
                    <td className="py-1.5 pr-3">{p.name}</td><td className="text-right">{p.views}</td><td className="text-right">{p.interest}</td>
                    <td className="text-right">{p.reviews}</td><td className="text-right">{p.cart}</td><td className="text-right">{pct(p.cart, p.views)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Box>

      <div className="grid gap-5 lg:grid-cols-3">
        <Box title="Katalog & kategori yang dilihat"><Bars rows={r.categories.map((c) => ({ label: c.name, value: c.visitors, sub: `${c.views}× dibuka` }))} /></Box>
        <Box title="Kata pencarian"><Bars rows={r.searches.map((s) => ({ label: s.q, value: s.visitors, sub: `${s.count}× dicari` }))} /></Box>
        <Box title="Perangkat"><Bars rows={r.devices.map((d) => ({ label: d.device, value: d.visitors }))} /></Box>
      </div>

      <Box title="Pengunjung" hint="200 pengunjung terakhir. Klik untuk melihat perjalanannya.">
        <div className="mb-3 flex flex-wrap gap-2 text-sm">
          <Link href={href({ days })} className={`rounded-full border px-3 py-1 ${!stage ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-200 text-zinc-600 hover:bg-zinc-50"}`}>Semua</Link>
          {STAGES.map((s) => (
            <Link key={s.key} href={href({ days, stage: s.key })} className={`rounded-full border px-3 py-1 ${stage === s.key ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-200 text-zinc-600 hover:bg-zinc-50"}`}>
              Berhenti di: {s.label}
            </Link>
          ))}
        </div>
        {!visitors.length ? <p className="text-sm text-zinc-500">Belum ada pengunjung.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-zinc-600"><tr><th className="py-2">Terakhir aktif</th><th>Pengunjung</th><th>Tahap terjauh</th><th>Produk terakhir</th><th>Sumber</th><th className="text-right">Event</th></tr></thead>
              <tbody>
                {visitors.map((v) => (
                  <tr key={v.vid} className={`border-t border-zinc-100 ${v.vid === vid ? "bg-brand/5" : ""}`}>
                    <td className="whitespace-nowrap py-1.5 pr-3 tabular-nums">{time(v.last_at)}</td>
                    <td className="pr-3"><Link className="underline" href={href({ days, stage, vid: v.vid })}>{v.name || `Pengunjung ${v.vid.slice(-6)}`}</Link><span className="block text-xs text-zinc-500">{v.device} · {v.sessions} sesi</span></td>
                    <td className="pr-3"><span className={`rounded px-2 py-0.5 text-xs ${STAGE_TONE[v.stage]}`}>{STAGE_LABEL[v.stage]}</span>{v.value > 0 && <span className="block text-xs text-zinc-500">{rp(v.value)}</span>}</td>
                    <td className="pr-3">{v.last_product || "-"}</td>
                    <td className="pr-3">{v.source}</td>
                    <td className="text-right tabular-nums">{v.events}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Box>
    </div>
  );
}
