import { connection } from "next/server";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin/session";
import { db } from "@/lib/db/server";
import { queryLeads, waLink, type LeadRow } from "@/lib/checkout/leads";
import { rupiah } from "@/lib/checkout/service";
import { LeadContactButton } from "@/components/admin/lead-actions";
import { AdCell } from "@/components/admin/ad-cell";
import { adInfoForOrders, accountLabel, accountOf, type AdInfo } from "@/lib/checkout/ad-names";
import { adSource } from "@/lib/checkout/ad-source";
import { itemImages, RANGES, type Range } from "@/lib/admin/order-insights";
import { leadInsights } from "@/lib/admin/lead-insights";
import { mediaUrl } from "@/lib/store/media";
import { currentStore } from "@/lib/store/site";
import { Avatar, Pic, shortDate, Thumbs } from "@/components/admin/mate";
import { LeadInsightsPanel } from "@/components/admin/lead-insights-panel";
import NewPage from "@/components/admin-new/pages/calon-pembeli";

const TABS: [string, string][] = [["open", "Belum dihubungi"], ["contacted", "Sudah dihubungi"], ["ordered", "Jadi beli"], ["all", "Semua"]];
const PER_PAGE = 30;
const DAY = 86400_000;

/** Status tindak lanjut: ikon + warna + teks. */
const STATUS: Record<string, [string, string, string]> = {
  open: ["Belum dihubungi", "bg-amber-50 text-amber-700", "M12 7v5l3 2 M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z"],
  contacted: ["Sudah dihubungi", "bg-sky-50 text-sky-700", "M4 5h16v11H8l-4 4z"],
  ordered: ["Jadi beli", "bg-emerald-50 text-emerald-700", "M5 12l4 4 10-10"],
};
function LeadBadge({ status }: { status: string }) {
  const [label, cls, d] = STATUS[status] ?? [status, "bg-zinc-100 text-zinc-600", "M12 12h0"];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ${cls}`}>
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
      {label}
    </span>
  );
}

/** Umur sejak terakhir mengisi form, mis. "3 jam lalu". */
function ago(d: Date, now: number) {
  const m = Math.max(0, Math.round((now - new Date(d).getTime()) / 60000));
  if (m < 60) return `${m} menit lalu`;
  if (m < 1440) return `${Math.round(m / 60)} jam lalu`;
  return `${Math.round(m / 1440)} hari lalu`;
}

const followText = (l: LeadRow) => `Halo${l.customer_name ? ` Kak ${l.customer_name}` : ""}, kami dari Reglow. Pesananmu belum selesai, ada yang bisa kami bantu?`;

function WaIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 20l1.3-4A8 8 0 1 1 8 18.7z M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8a4 4 0 0 1-1.8-1.8l.8-1-1-2z" /></svg>;
}

/** Pratinjau calon pembeli (popover bawaan browser): kontak, alamat, keranjang, sumber iklan, tindak lanjut. */
function QuickView({ l, imgs, names }: { l: LeadRow; imgs: Map<string, string>; names: Map<string, AdInfo> }) {
  const id = `lv-${l.id}`;
  return (
    <>
      <button type="button" popoverTarget={id} aria-label={`Pratinjau ${l.customer_name || l.customer_phone}`}
        className="grid h-8 w-8 place-items-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-brand">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></svg>
      </button>
      <div id={id} popover="auto" className="qv m-auto w-[min(92vw,26rem)] rounded-2xl border border-zinc-200 bg-white p-0 text-left text-sm shadow-2xl backdrop:bg-zinc-900/30">
        <div className="flex items-center gap-3 border-b border-zinc-100 p-4">
          <Avatar name={l.customer_name || l.customer_phone} />
          <div className="min-w-0 flex-1">
            <div className="truncate font-semibold">{l.customer_name || "Tanpa nama"}</div>
            <div className="text-xs text-zinc-500">{l.customer_phone}{l.customer_email ? ` · ${l.customer_email}` : ""}</div>
          </div>
          <button type="button" popoverTarget={id} popoverTargetAction="hide" aria-label="Tutup" className="grid h-8 w-8 place-items-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        <div className="space-y-4 p-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <LeadBadge status={l.status} />{l.order_code && <span className="font-medium">{l.order_code}</span>}
            <span className="text-zinc-500">Terakhir diisi {shortDate(l.updated_at)}</span>
          </div>
          <div className="text-xs">
            <div className="text-zinc-500">Alamat</div>
            <div className="mt-0.5">{l.address || "Belum diisi"}{l.district_label && <span className="block text-zinc-500">{l.district_label}</span>}</div>
            {l.note && <div className="mt-1 text-zinc-500">Catatan: {l.note}</div>}
          </div>
          {l.items.length > 0 ? (
            <ul className="space-y-2">
              {l.items.map((it, i) => (
                <li key={i} className="flex items-center gap-3">
                  <Pic src={imgs.get(it.id)} name={it.name} size={40} className="h-10 w-10 shrink-0 rounded-lg bg-zinc-100" />
                  <span className="min-w-0 flex-1"><span className="line-clamp-2">{it.name}</span><span className="text-xs text-zinc-500">x{it.qty}</span></span>
                  <span className="tabular-nums">{rupiah(it.price * it.qty)}</span>
                </li>
              ))}
            </ul>
          ) : <p className="text-xs text-zinc-500">Belum memilih produk.</p>}
          <div className="flex justify-between border-t border-zinc-100 pt-3 font-semibold"><span>Subtotal keranjang</span><span className="tabular-nums">{l.subtotal ? rupiah(l.subtotal) : "-"}</span></div>
          <div className="rounded-xl bg-zinc-50 p-3 text-xs"><AdCell utm={l.utm} names={names} /></div>
        </div>
        <div className="flex flex-wrap items-start gap-2 border-t border-zinc-100 p-4">
          {l.customer_phone && <a href={waLink(l.customer_phone, followText(l))} target="_blank" rel="noopener noreferrer" className="btn inline-flex flex-1 items-center justify-center gap-2"><WaIcon />Chat WhatsApp</a>}
          {l.status !== "ordered" && <LeadContactButton id={l.id} contacted={l.status === "contacted"} />}
        </div>
      </div>
    </>
  );
}

function Source({ utm, names }: { utm: Record<string, string> | null; names: Map<string, AdInfo> }) {
  const ad = adSource(utm);
  if (!ad) return <span className="text-zinc-400">Organik</span>;
  const acc = accountOf(names, utm);
  return <div className="leading-tight"><div className="font-medium">{ad.platform}</div><div className="max-w-[10rem] truncate text-zinc-500">{acc ? accountLabel(acc) : utm?.rg_px ? `Pixel ${utm.rg_px}` : "-"}</div></div>;
}

export default async function LeadsPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string; r?: string }> }) {
  if (currentStore().newAdmin) return <NewPage searchParams={searchParams} />;
  await connection();
  await requireAdmin("leads"); // data pribadi: cek admin di halaman juga, bukan hanya di layout
  const sp = await searchParams;
  const tab = TABS.some(([k]) => k === sp.status) ? (sp.status as string) : "open";
  const page = Math.max(1, Number(sp.page) || 1);
  const range: Range = sp.r && sp.r in RANGES ? (sp.r as Range) : "month";
  const conn = db();
  let res: Awaited<ReturnType<typeof queryLeads>>;
  let insights: Awaited<ReturnType<typeof leadInsights>>;
  try {
    res = await queryLeads(conn, { status: tab === "all" ? "" : tab, search: sp.q?.trim(), page, perPage: PER_PAGE, store: currentStore().id });
    insights = await leadInsights(conn, new Date(), { range, mediaUrl, store: currentStore().id });
  } catch (e) {
    // Tampilkan kode error database (tanpa detail koneksi) supaya penyebabnya bisa dilacak.
    const err = e as { code?: string; message?: string };
    return (
      <div>
        <h1 className="mb-3 text-3xl font-bold tracking-tight">Calon Pembeli</h1>
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
          Data calon pembeli belum bisa dibaca. Kode: {err.code ?? "unknown"}. {String(err.message ?? "").slice(0, 200)}
        </p>
      </div>
    );
  }
  const { total, rows } = res;
  const names = await adInfoForOrders(conn, rows.map((r) => r.utm)).catch(() => new Map<string, AdInfo>());
  const imgs = await itemImages(conn, rows.flatMap((r) => r.items.map((i) => i.id)), mediaUrl).catch(() => new Map<string, string>());
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const now = new Date().getTime();
  const href = (o: Record<string, string | number | undefined>) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries({ status: tab, q: sp.q, r: range === "month" ? undefined : range, ...o })) if (v) q.set(k, String(v));
    return `/admin/calon-pembeli?${q.toString()}`;
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
      <div className="min-w-0">
        <div className="mb-5">
          <h1 className="text-3xl font-bold tracking-tight">Calon Pembeli</h1>
          <p className="mt-1 max-w-2xl text-sm text-zinc-500">
            Orang yang sudah mengisi form checkout (minimal nomor WhatsApp) tapi belum menyelesaikan pesanan. Otomatis pindah ke &quot;Jadi beli&quot; saat order dengan nomor yang sama masuk.
          </p>
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-2">
          <nav className="flex flex-wrap gap-1.5" aria-label="Filter status">
            {TABS.map(([k, l]) => (
              <Link key={k} href={href({ status: k, page: undefined })} aria-current={tab === k ? "page" : undefined}
                className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${tab === k ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-200 text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50"}`}>{l}</Link>
            ))}
          </nav>
          <form className="ml-auto flex gap-2">
            <input type="hidden" name="status" value={tab} />
            {range !== "month" && <input type="hidden" name="r" value={range} />}
            <input name="q" type="search" defaultValue={sp.q} placeholder="Cari nama, HP, alamat" aria-label="Cari calon pembeli" className="inp w-56 rounded-full" />
            <button className="btn-2 rounded-full">Cari</button>
          </form>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-zinc-200">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-zinc-500">
              <tr className="border-b border-zinc-200">
                <th className="px-4 py-3 font-medium">Calon pembeli</th><th className="px-3 py-3 font-medium">Lokasi</th><th className="px-3 py-3 font-medium">Keranjang</th>
                <th className="px-3 py-3 text-right font-medium">Nilai</th><th className="px-3 py-3 font-medium">Terakhir diisi</th><th className="px-3 py-3 font-medium">Status</th>
                <th className="px-3 py-3 font-medium">Sumber</th><th className="px-2 py-3"><span className="sr-only">Aksi</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((l) => {
                const late = l.status === "open" && now - new Date(l.updated_at).getTime() > DAY;
                return (
                  <tr key={l.id} className="border-t border-zinc-100 transition-colors first:border-t-0 hover:bg-zinc-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5"><Avatar name={l.customer_name || l.customer_phone} />
                        <div className="min-w-0"><div className="max-w-[11rem] truncate font-medium">{l.customer_name || "Tanpa nama"}</div><div className="text-xs text-zinc-500">{l.customer_phone}</div></div>
                      </div>
                    </td>
                    <td className="max-w-[12rem] px-3 py-3 text-xs"><div className="truncate">{l.district_label || <span className="text-zinc-400">Belum diisi</span>}</div>{!l.address && <div className="text-zinc-400">Alamat kosong</div>}</td>
                    <td className="px-3 py-3"><Thumbs items={l.items} imgs={imgs} /></td>
                    <td className="px-3 py-3 text-right font-medium whitespace-nowrap tabular-nums">{l.subtotal ? rupiah(l.subtotal) : "-"}</td>
                    <td className="px-3 py-3 whitespace-nowrap"><div className="text-zinc-600">{shortDate(l.updated_at)}</div><div className={`text-xs ${late ? "font-medium text-rose-600" : "text-zinc-400"}`}>{ago(l.updated_at, now)}</div></td>
                    <td className="px-3 py-3"><LeadBadge status={l.status} />{l.order_code && <div className="mt-1 text-[11px] text-zinc-500">{l.order_code}</div>}</td>
                    <td className="px-3 py-3 text-xs"><Source utm={l.utm} names={names} /></td>
                    <td className="px-2 py-3">
                      <div className="flex items-center justify-end gap-1">
                        {l.customer_phone && l.status !== "ordered" && (
                          <a href={waLink(l.customer_phone, followText(l))} target="_blank" rel="noopener noreferrer" aria-label={`Chat WhatsApp ${l.customer_name || l.customer_phone}`}
                            className="grid h-8 w-8 place-items-center rounded-lg text-emerald-600 hover:bg-emerald-50"><WaIcon /></a>
                        )}
                        <QuickView l={l} imgs={imgs} names={names} />
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!rows.length && <tr><td colSpan={8} className="p-10 text-center text-zinc-500">Belum ada calon pembeli.</td></tr>}
            </tbody>
          </table>
        </div>
        {pages > 1 && (
          <div className="mt-4 flex items-center justify-between gap-3 text-sm">
            <span className="text-zinc-500">Halaman {page} dari {pages} ({total} calon pembeli)</span>
            <div className="flex gap-2">
              {page > 1 && <Link className="btn-2" href={href({ page: page - 1 })}>← Sebelumnya</Link>}
              {page < pages && <Link className="btn-2" href={href({ page: page + 1 })}>Berikutnya →</Link>}
            </div>
          </div>
        )}
      </div>
      <LeadInsightsPanel d={insights} href={(r) => href({ r: r === "month" ? undefined : r, page: undefined })} />
    </div>
  );
}
