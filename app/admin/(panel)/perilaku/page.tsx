import Link from "next/link";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin/session";
import { db } from "@/lib/db/server";
import { currentStore } from "@/lib/store/site";
import { behaviorReport, isStage, STAGES, visitorJourney, visitorList, type Stage } from "@/lib/track/report";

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

function Box({ title, children, hint }: { title: string; children: React.ReactNode; hint?: string }) {
  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-4">
      <h2 className="text-sm font-semibold">{title}</h2>
      {hint && <p className="mb-2 text-xs text-zinc-500">{hint}</p>}
      <div className="mt-2">{children}</div>
    </section>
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
            <div className="mt-0.5 h-1.5 rounded bg-zinc-100"><div className="h-1.5 rounded bg-brand/70" style={{ width: `${(r.value / max) * 100}%` }} /></div>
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
  const total = r.funnel[0].visitors;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="h1">Perilaku Pengunjung</h1>
        <p className="max-w-3xl text-sm text-zinc-600">
          Apa yang dilihat dan dilakukan pengunjung di toko: katalog, produk, pencarian, keranjang sampai pembelian. Event yang sama juga dikirim ke semua Pixel Meta dan TikTok (atur di Pengaturan Checkout → Tracking).
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {RANGES.map(([d, label]) => (
            <Link key={d} href={href({ days: d, stage })} className={`rounded-full border px-3 py-1 text-sm ${d === days ? "border-brand bg-brand/10 text-brand" : "border-zinc-200 text-zinc-700"}`}>{label}</Link>
          ))}
        </div>
      </div>

      {vid && (
        <Box title={`Perjalanan pengunjung ${vid}`} hint="Urutan event dari yang paling awal. Waktu dalam WIB.">
          <p className="mb-3 text-sm"><Link className="underline" href={href({ days, stage })}>← Tutup</Link></p>
          {!journey.length ? <p className="text-sm text-zinc-500">Tidak ada data untuk pengunjung ini.</p> : (
            <ol className="relative space-y-2 border-l border-zinc-200 pl-4 text-sm">
              {journey.map((e, i) => (
                <li key={i}>
                  <span className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full border-2 border-white bg-brand/70" />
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

      <Box title="Corong belanja" hint="Jumlah pengunjung unik yang melakukan tiap tahap. Pengunjung dari landing page bisa langsung ke checkout tanpa melihat produk di toko.">
        <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {r.funnel.map((f, i) => (
            <div key={f.key} className="rounded-md bg-zinc-50 p-3">
              <div className="text-xs text-zinc-600">{f.label}</div>
              <div className="text-2xl font-semibold tabular-nums">{f.visitors.toLocaleString("id-ID")}</div>
              <div className="text-xs text-zinc-500">{i ? `${pct(f.visitors, total)} dari pengunjung` : `${days} hari terakhir`}</div>
            </div>
          ))}
        </div>
      </Box>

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

      <div className="grid gap-5 lg:grid-cols-2">
        <Box title="Katalog & kategori yang dilihat"><Bars rows={r.categories.map((c) => ({ label: c.name, value: c.visitors, sub: `${c.views}× dibuka` }))} /></Box>
        <Box title="Kata pencarian"><Bars rows={r.searches.map((s) => ({ label: s.q, value: s.visitors, sub: `${s.count}× dicari` }))} /></Box>
        <Box title="Sumber pengunjung" hint="Dari utm_source di link iklan, atau situs asal."><Bars rows={r.sources.map((s) => ({ label: s.source, value: s.visitors }))} /></Box>
        <Box title="Perangkat"><Bars rows={r.devices.map((d) => ({ label: d.device, value: d.visitors }))} /></Box>
      </div>

      <Box title="Pengunjung" hint="200 pengunjung terakhir. Klik untuk melihat perjalanannya.">
        <div className="mb-3 flex flex-wrap gap-2 text-sm">
          <Link href={href({ days })} className={`rounded-full border px-3 py-1 ${!stage ? "border-brand bg-brand/10 text-brand" : "border-zinc-200"}`}>Semua</Link>
          {STAGES.map((s) => (
            <Link key={s.key} href={href({ days, stage: s.key })} className={`rounded-full border px-3 py-1 ${stage === s.key ? "border-brand bg-brand/10 text-brand" : "border-zinc-200"}`}>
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
