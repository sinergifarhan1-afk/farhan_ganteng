import { DrawerKeys } from "@/components/admin-new/drawer-keys";
import Link from "next/link";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin/session";
import { db } from "@/lib/db/server";
import { currentStore } from "@/lib/store/site";
import { behaviorReport, isStage, STAGES, visitorJourney, visitorList, type JourneyRow, type Stage } from "@/lib/track/report";
import { funnelDashboard, type FunnelKpi } from "@/lib/track/funnel";
import { dayLabel, FunnelBars, Sparkline, TREND, TrendCharts } from "@/components/admin-new/funnel-charts";
import { Tabs } from "@/components/admin-new/mate";

const RANGES = [[1, "Hari ini"], [7, "7 hari"], [30, "30 hari"], [90, "90 hari"]] as const;
const STAGE_LABEL = Object.fromEntries(STAGES.map((s) => [s.key, s.label])) as Record<Stage, string>;
const STAGE_BADGE: Record<Stage, string> = { visit: "b-mute", view: "b-mute", cart: "b-info", checkout_page: "b-warn", order: "b-warn", purchase: "b-ok" };

const fmt = new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
const time = (iso: string) => fmt.format(new Date(iso));
const rp = (n: number) => "Rp" + Math.round(n).toLocaleString("id-ID");
/** Alamat halaman yang mudah dibaca, mis. "/checkout" atau "#/p/serum". */
function shortUrl(u: string) {
  try { const x = new URL(u); return (x.pathname + x.hash).slice(0, 80) || "/"; } catch { return u.slice(0, 80); }
}
const num = (n: number) => n.toLocaleString("id-ID");
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "-");

function Box({ title, children, hint, className = "" }: { title: string; children: React.ReactNode; hint?: string; className?: string }) {
  return (
    <section className={`card min-w-0 ${className}`}>
      <h2 className="text-sm font-bold">{title}</h2>
      {hint && <p className="mt-0.5 text-xs text-zinc-500">{hint}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** Selisih dengan periode sebelumnya. `invert` = turun itu baik. */
function Delta({ now, prev, unit = "", invert = false }: { now: number; prev: number; unit?: string; invert?: boolean }) {
  const diff = Math.round((now - prev) * 10) / 10;
  const good = invert ? diff < 0 : diff > 0;
  if (!diff) return <span className="text-zinc-500">sama dengan periode sebelumnya</span>;
  return <span className="text-zinc-500"><span className={`font-semibold tabular-nums ${good ? "text-emerald-700" : "text-red-700"}`}>{diff > 0 ? "naik" : "turun"} {num(Math.abs(diff))}{unit}</span> dari periode sebelumnya</span>;
}

/** Baris ringkasan: angka, tren harian, dan perbandingan dengan periode sebelumnya. */
function Metric({ label, value, now, prev, unit, invert, series }: { label: string; value: string; now: number; prev: number; unit?: string; invert?: boolean; series: number[] }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_72px_auto] items-center gap-x-3 border-t border-zinc-200 py-2.5">
      <dt className="text-[13px]">{label}</dt>
      <dd><Sparkline values={series} label={`Tren harian ${label}`} /></dd>
      <dd className="min-w-14 text-right text-sm font-semibold tabular-nums">{value}</dd>
      <dd className="col-span-3 text-xs"><Delta now={now} prev={prev} unit={unit} invert={invert} /></dd>
    </div>
  );
}

function Bars({ rows, empty }: { rows: { label: string; value: number; sub?: string }[]; empty: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length) return <p className="text-[13px] text-zinc-500">{empty}</p>;
  return (
    <ul className="space-y-3 text-[13px]">
      {rows.map((r) => (
        <li key={r.label}>
          <div className="flex justify-between gap-3"><span className="truncate" title={r.label}>{r.label}</span><span className="font-semibold tabular-nums">{num(r.value)}</span></div>
          <div aria-hidden="true" className="mt-1 h-1.5 rounded-sm bg-zinc-100"><div className="h-full rounded-sm bg-indigo-500" style={{ width: `${(r.value / max) * 100}%` }} /></div>
          {r.sub && <div className="mt-1 text-xs text-zinc-500">{r.sub}</div>}
        </li>
      ))}
    </ul>
  );
}

/** Keterangan tambahan satu event di perjalanan pengunjung. */
function eventDetail(e: JourneyRow) {
  const d = e.detail, str = (k: string, pre = "") => (typeof d[k] === "string" && d[k] ? pre + d[k] : "");
  return [
    e.event === "PageView" && shortUrl(e.url), e.product, e.category, e.search && `"${e.search}"`,
    str("_variant", "varian "), str("_code", "kode "), str("payment_method"), str("_order", "pesanan "), str("_source", "dari "),
    e.value != null && e.value > 0 && rp(e.value),
  ].filter(Boolean).join(", ");
}

/** Panel kanan berisi perjalanan satu pengunjung; dibuka lewat alamat halaman supaya bisa dibagikan. */
function JourneyDrawer({ name, journey, close }: { name: string; journey: JourneyRow[]; close: string }) {
  return (
    <>
      <Link href={close} scroll={false} aria-hidden="true" tabIndex={-1} className="fixed inset-0 z-30 bg-zinc-900/30" />
      <aside role="dialog" aria-label={`Perjalanan ${name}`} tabIndex={-1} className="drawer z-40">
        <DrawerKeys close={close} />
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1"><h2 className="text-base font-bold break-words">Perjalanan {name}</h2><p className="mt-0.5 text-xs text-zinc-500">Dari yang paling awal, waktu WIB.</p></div>
          <Link href={close} scroll={false} className="btn-2 btn-sm">Tutup</Link>
        </div>
        {!journey.length ? <p className="mt-5 text-[13px] text-zinc-500">Tidak ada data untuk pengunjung ini. Datanya mungkin sudah lewat masa simpan.</p> : (
          <ol className="mt-4 text-[13px]">
            {journey.map((e, i) => {
              const detail = eventDetail(e);
              return (
                <li key={i} className="flex gap-3.5 border-t border-zinc-200 py-2.5">
                  <span className="w-24 shrink-0 text-xs leading-5 text-zinc-500 tabular-nums">{time(e.at)}</span>
                  <span className="min-w-0 break-words"><span className="font-semibold">{e.label}</span>{detail && <span className="block text-zinc-600">{detail}</span>}</span>
                </li>
              );
            })}
          </ol>
        )}
      </aside>
    </>
  );
}

function href(p: { days: number; stage?: string; vid?: string }) {
  const q = new URLSearchParams({ hari: String(p.days) });
  if (p.stage) q.set("tahap", p.stage);
  if (p.vid) q.set("pengunjung", p.vid);
  return `/admin/perilaku?${q}`;
}

export default async function BehaviorPage({ searchParams }: { searchParams: Promise<{ hari?: string; tahap?: string; pengunjung?: string }> }) {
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
    view: "Perjelas tombol dan banner ke produk di halaman depan.",
    cart: "Tonjolkan manfaat, ulasan, dan harga coret di halaman produk.",
    checkout_page: "Ingatkan isi keranjang; buat tombol checkout lebih menonjol.",
    order: "Sederhanakan form checkout; follow up lewat Calon Pembeli.",
    purchase: "Tagih pembayaran yang menunggu; dorong pilihan COD.",
  };
  const farMax = Math.max(1, ...Object.values(f.farthest));

  const visitorName = (v: { vid: string; name?: string | null }) => v.name || `Pengunjung ${v.vid.slice(-6)}`;
  const stopped = STAGES.reduce((n, x) => n + f.farthest[x.key], 0);

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="h1">Perilaku Pengunjung</h1>
          <p className="sub">Di tahap mana pengunjung berhenti sebelum membeli, dan dari mana pembeli datang. Data yang sama dikirim ke Pixel Meta dan TikTok (atur di Pengaturan Checkout, bagian Tracking).</p>
        </div>
        <Tabs label="Periode" value={String(days)} items={RANGES.map(([d, l]) => [String(d), l] as const)} href={(d) => href({ days: Number(d), stage })} />
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-5">
          <Box title="Corong belanja" hint="Pengunjung yang sampai minimal ke tiap tahap. Pengunjung landing page bisa langsung ke checkout.">
            {steps[0].visitors ? <FunnelBars steps={steps} /> : <p className="text-[13px] text-zinc-500">Belum ada kunjungan di periode ini. Coba pilih periode yang lebih panjang.</p>}
          </Box>
          <div className="grid gap-5 lg:grid-cols-2">
            <Box title="Temuan" hint="Dihitung otomatis dari data periode ini.">
              <ul className="divide-y divide-zinc-200 text-[13px] *:py-3 *:first:pt-0 *:last:pb-0">
                {worst && worst.lost > 0 && (
                  <li><div className="font-semibold text-red-700">Penurunan terbesar</div>
                    <p className="mt-0.5 text-zinc-600">{worst.rate}% pengunjung berhenti antara {worst.from.label.toLowerCase()} dan {worst.to.label.toLowerCase()}.</p>
                    <Link href={`${href({ days, stage: worst.from.key })}#pengunjung`} className="mt-1 inline-block font-semibold text-accent underline">Lihat pengunjungnya</Link></li>
                )}
                {bestSource && (
                  <li><div className="font-semibold">Sumber terbaik</div>
                    <p className="mt-0.5 text-zinc-600">{bestSource.source}: konversi {num(bestSource.conversion)}% dari {num(bestSource.visitors)} pengunjung.</p></li>
                )}
                {leaky && (
                  <li><div className="font-semibold">Banyak dilihat, jarang masuk keranjang</div>
                    <p className="mt-0.5 text-zinc-600">{leaky.name}: {num(leaky.views)} pengunjung melihat, {num(leaky.cart)} masuk keranjang ({pct(leaky.cart, leaky.views)}).</p></li>
                )}
                {!(worst && worst.lost > 0) && !bestSource && !leaky && <li className="text-zinc-500">Kunjungan di periode ini belum cukup untuk dibandingkan.</li>}
              </ul>
            </Box>
            <Box title="Berhenti di tahap" hint="Tahap terjauh tiap pengunjung. Klik untuk melihat orangnya.">
              <ul className="space-y-1 text-[13px]">
                {STAGES.map((s) => (
                  <li key={s.key}>
                    <Link href={`${href({ days, stage: s.key })}#pengunjung`} className="-mx-2 block rounded-lg px-2 py-1.5 hover:bg-zinc-50">
                      <div className="flex justify-between gap-3"><span>{s.label}</span><span className="font-semibold tabular-nums">{num(f.farthest[s.key])}</span></div>
                      <div aria-hidden="true" className="mt-1 h-1.5 rounded-sm bg-zinc-100"><div className="h-full rounded-sm bg-indigo-500" style={{ width: `${(f.farthest[s.key] / farMax) * 100}%` }} /></div>
                    </Link>
                  </li>
                ))}
              </ul>
            </Box>
          </div>
        </div>

        <section className="card">
          <h2 className="text-[13px] font-semibold">Konversi keseluruhan</h2>
          <div className="mt-1 text-[40px] leading-tight font-bold tracking-[-.02em] tabular-nums">{num(k.conversion)}%</div>
          <p className="text-[13px] text-zinc-500">{num(k.buyers)} pembeli dari {num(k.visitors)} pengunjung, {num(steps[0].visitors - k.buyers)} berhenti.</p>
          <p className="mt-1 text-xs"><Delta now={k.conversion} prev={f.prev.conversion} unit=" poin" /></p>
          <div className="mt-2"><Sparkline values={f.series.map((p) => (p.visit ? (p.purchase / p.visit) * 100 : 0))} label="Tren harian konversi" /></div>
          <div className="mt-4 border-t border-zinc-200 pt-3.5">
            <h3 className="text-[13px] font-semibold">Penurunan terbesar</h3>
            {worst && worst.lost > 0 ? (
              <>
                <p className="mt-1 text-[15px] font-semibold">{worst.from.label} ke {worst.to.label.toLowerCase()} ({num(worst.lost)})</p>
                <p className="mt-1.5 text-[13px] text-zinc-500">Yang bisa diperbaiki: {SAVE[worst.to.key]}</p>
              </>
            ) : <p className="mt-1 text-[13px] text-zinc-500">Belum ada penurunan di periode ini.</p>}
          </div>
          <dl className="mt-4">
            <Metric label="Pengunjung" value={num(k.visitors)} now={k.visitors} prev={f.prev.visitors} series={f.series.map((p) => p.visit)} />
            <Metric label="Pembeli" value={num(k.buyers)} now={k.buyers} prev={f.prev.buyers} series={f.series.map((p) => p.purchase)} />
            <Metric label="Masuk checkout" value={num(k.checkout)} now={k.checkout} prev={f.prev.checkout} series={f.series.map((p) => p.checkout_page)} />
            <Metric label="Tinggalkan checkout" value={`${num(k.abandon)}%`} now={k.abandon} prev={f.prev.abandon} unit=" poin" invert
              series={f.series.map((p) => (p.checkout_page ? ((p.checkout_page - p.order) / p.checkout_page) * 100 : 0))} />
          </dl>
        </section>
      </div>

      <Box title="Tren harian" hint="Persen pengunjung tiap hari yang sampai ke tahap itu (WIB). Skala tiap grafik berbeda. Arahkan kursor untuk angka.">
        <TrendCharts series={f.series} />
        <details className="mt-4">
          <summary className="btn-2 btn-sm">Lihat tabel</summary>
          <div className="mt-3 max-h-80 overflow-auto">
            <table className="tbl tabular-nums">
              <thead><tr><th>Tanggal</th><th className="text-right">Pengunjung</th>{TREND.map((t) => <th key={t.key} className="text-right">{t.label}</th>)}</tr></thead>
              <tbody>{f.series.map((p) => <tr key={p.day}><td className="whitespace-nowrap">{dayLabel(p.day)}</td><td className="text-right">{num(p.visit)}</td>{TREND.map((t) => <td key={t.key} className="text-right">{num(p[t.key])}</td>)}</tr>)}</tbody>
            </table>
          </div>
        </details>
      </Box>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section className="min-w-0">
          <h2 className="text-sm font-bold">Sumber pengunjung</h2>
          <p className="mt-0.5 mb-3 text-xs text-zinc-500">Sumber pertama tiap pengunjung (utm_source atau situs asal).</p>
          <div className="tblbox">
            <table className="tbl stack">
              <thead><tr><th>Sumber</th><th className="text-right">Pengunjung</th><th className="text-right">Beli</th><th className="text-right">Konversi</th></tr></thead>
              <tbody>
                {f.sources.map((s) => (
                  <tr key={s.source}>
                    <td data-l="Sumber"><span className="min-w-0 break-words">{s.source}</span></td>
                    <td data-l="Pengunjung" className="text-right tabular-nums">{num(s.visitors)}</td>
                    <td data-l="Beli" className="text-right tabular-nums">{num(s.buyers)}</td>
                    <td data-l="Konversi" className="text-right font-semibold tabular-nums">{num(s.conversion)}%</td>
                  </tr>
                ))}
                {!f.sources.length && <tr><td colSpan={4} className="empty">Belum ada kunjungan di periode ini.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
        <section className="min-w-0">
          <h2 className="text-sm font-bold">Produk paling diminati</h2>
          <p className="mt-0.5 mb-3 text-xs text-zinc-500">Pengunjung unik. Tertarik = 15 detik di halaman produk, pilih varian, atau buka pilihan beli.</p>
          <div className="tblbox">
            <table className="tbl stack">
              <thead><tr><th>Produk</th><th className="text-right">Lihat</th><th className="text-right">Tertarik</th><th className="text-right">Baca ulasan</th><th className="text-right">Keranjang</th><th className="text-right">Lihat ke keranjang</th></tr></thead>
              <tbody>
                {r.products.map((p) => (
                  <tr key={p.slug}>
                    <td className="font-semibold"><span className="line-clamp-2" title={p.name}>{p.name}</span></td>
                    <td data-l="Lihat" className="text-right tabular-nums">{num(p.views)}</td>
                    <td data-l="Tertarik" className="text-right tabular-nums">{num(p.interest)}</td>
                    <td data-l="Baca ulasan" className="text-right tabular-nums">{num(p.reviews)}</td>
                    <td data-l="Keranjang" className="text-right tabular-nums">{num(p.cart)}</td>
                    <td data-l="Lihat ke keranjang" className="text-right font-semibold tabular-nums">{pct(p.cart, p.views)}</td>
                  </tr>
                ))}
                {!r.products.length && <tr><td colSpan={6} className="empty">Belum ada produk yang dilihat di periode ini.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-3">
        <Box title="Katalog dan kategori yang dilihat"><Bars empty="Belum ada kategori yang dibuka." rows={r.categories.map((c) => ({ label: c.name, value: c.visitors, sub: `dibuka ${num(c.views)} kali` }))} /></Box>
        <Box title="Kata pencarian"><Bars empty="Belum ada yang memakai pencarian." rows={r.searches.map((s) => ({ label: s.q, value: s.visitors, sub: `dicari ${num(s.count)} kali` }))} /></Box>
        <Box title="Perangkat"><Bars empty="Belum ada kunjungan." rows={r.devices.map((d) => ({ label: d.device, value: d.visitors }))} /></Box>
      </div>

      <section id="pengunjung" className="min-w-0 scroll-mt-20">
        <h2 className="text-sm font-bold">Pengunjung</h2>
        <p className="mt-0.5 mb-3 text-xs text-zinc-500">Dikelompokkan menurut tahap terjauh, paling banyak 200 pengunjung terakhir. Klik nama untuk melihat perjalanannya.</p>
        <nav className="seg" aria-label="Berhenti di tahap">
          {[{ key: "", label: "Semua", n: stopped }, ...STAGES.map((s) => ({ key: s.key, label: s.label, n: f.farthest[s.key] }))].map((t) => (
            <Link key={t.key} href={href({ days, stage: t.key })} scroll={false} aria-current={stage === t.key ? "page" : undefined}>{t.label}<span className="font-medium tabular-nums opacity-80">{num(t.n)}</span></Link>
          ))}
        </nav>
        <div className="tblbox mt-3">
          <table className="tbl stack">
            <thead><tr><th>Pengunjung</th><th>Tahap terjauh</th><th>Produk terakhir</th><th>Sumber</th><th>Terakhir aktif</th><th className="text-right">Event</th></tr></thead>
            <tbody>
              {visitors.map((v) => (
                <tr key={v.vid} className={v.vid === vid ? "bg-accent-soft" : undefined}>
                  <td><div><Link className="font-semibold text-accent hover:underline" scroll={false} href={href({ days, stage, vid: v.vid })}>{visitorName(v)}</Link><div className="text-xs text-zinc-500">{v.device}, {v.sessions} sesi</div></div></td>
                  <td data-l="Tahap terjauh"><div><span className={`badge ${STAGE_BADGE[v.stage]}`}>{STAGE_LABEL[v.stage]}</span>{v.value > 0 && <div className="mt-1 text-xs text-zinc-500 tabular-nums">{rp(v.value)}</div>}</div></td>
                  <td data-l="Produk terakhir"><span className="line-clamp-2 min-w-0" title={v.last_product || undefined}>{v.last_product || "-"}</span></td>
                  <td data-l="Sumber" className="text-zinc-600"><span className="min-w-0 break-words">{v.source}</span></td>
                  <td data-l="Terakhir aktif" className="whitespace-nowrap text-zinc-600 tabular-nums">{time(v.last_at)}</td>
                  <td data-l="Event" className="text-right tabular-nums">{num(v.events)}</td>
                </tr>
              ))}
              {!visitors.length && <tr><td colSpan={6} className="empty">{stage ? <>Tidak ada pengunjung yang berhenti di tahap ini. <Link href={href({ days })} scroll={false} className="font-semibold text-accent underline">Lihat semua</Link></> : "Belum ada pengunjung di periode ini."}</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      {vid && <JourneyDrawer name={visitorName(visitors.find((v) => v.vid === vid) ?? { vid })} journey={journey} close={href({ days, stage })} />}
    </>
  );
}
