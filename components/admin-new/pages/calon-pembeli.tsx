import { connection } from "next/server";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin/session";
import { db } from "@/lib/db/server";
import { leadCounts, queryLeads, waLink, type LeadRow } from "@/lib/checkout/leads";
import { rupiah } from "@/lib/checkout/service";
import { LeadContactButton, LeadPill } from "@/components/admin-new/lead-actions";
import { AdCell, AdSource } from "@/components/admin-new/ad-cell";
import { adInfoForOrders, type AdInfo } from "@/lib/checkout/ad-names";
import { itemImages, RANGES, type Range } from "@/lib/admin/order-insights";
import { leadInsights } from "@/lib/admin/lead-insights";
import { mediaUrl } from "@/lib/store/media";
import { currentStore } from "@/lib/store/site";
import { Drawer, ItemLines, Pager, SearchForm, shortDate, Tabs, Thumbs } from "@/components/admin-new/mate";
import { LeadInsightsPanel } from "@/components/admin-new/lead-insights-panel";

const TABS: [string, string][] = [["open", "Belum dihubungi"], ["contacted", "Sudah dihubungi"], ["ordered", "Jadi beli"], ["all", "Semua"]];
const EMPTY: Record<string, string> = {
  open: "Semua calon pembeli sudah dihubungi. Yang baru akan muncul di sini.",
  contacted: "Belum ada yang dihubungi. Mulai dari tab Belum dihubungi.",
  ordered: "Belum ada calon pembeli yang jadi beli.",
  all: "Belum ada calon pembeli. Orang yang mengisi nomor WhatsApp di checkout akan muncul di sini.",
};
const PER_PAGE = 30;
const DAY = 86400_000;

/** Umur sejak terakhir mengisi form, mis. "3 jam lalu". */
function ago(d: Date, now: number) {
  const m = Math.max(0, Math.round((now - new Date(d).getTime()) / 60000));
  if (m < 60) return `${m} menit lalu`;
  if (m < 1440) return `${Math.round(m / 60)} jam lalu`;
  return `${Math.round(m / 1440)} hari lalu`;
}

const followText = (l: LeadRow) => `Halo${l.customer_name ? ` Kak ${l.customer_name}` : ""}, kami dari ${currentStore().label}. Pesananmu belum selesai, ada yang bisa kami bantu?`;

/** Pratinjau calon pembeli: kontak, alamat, keranjang, sumber iklan, tindak lanjut. */
function QuickView({ l, imgs, names }: { l: LeadRow; imgs: Map<string, string>; names: Map<string, AdInfo> }) {
  return (
    <Drawer id={`lv-${l.id}`} name={l.customer_name || l.customer_phone} title={l.customer_name || "Tanpa nama"} sub={<><span className="code">{l.customer_phone}</span>{l.customer_email && <><br />{l.customer_email}</>}</>}
      footer={<>{l.customer_phone && <a href={waLink(l.customer_phone, followText(l))} target="_blank" rel="noopener noreferrer" className="btn">Chat WhatsApp</a>}{l.status !== "ordered" && <LeadContactButton id={l.id} contacted={l.status === "contacted"} />}</>}>
      <div className="flex flex-wrap items-center gap-2"><LeadPill status={l.status} />{l.order_code && <span className="code">{l.order_code}</span>}<span className="text-xs text-zinc-500">Terakhir diisi {shortDate(l.updated_at)}</span></div>
      <dl className="space-y-3 text-[13px]">
        <div><dt className="text-xs font-semibold text-zinc-500">Alamat</dt><dd className="mt-0.5">{l.address || "Belum diisi"}{l.district_label && <span className="block text-zinc-500">{l.district_label}</span>}</dd></div>
        {l.note && <div><dt className="text-xs font-semibold text-zinc-500">Catatan</dt><dd className="mt-0.5">{l.note}</dd></div>}
        <div><dt className="text-xs font-semibold text-zinc-500">Sumber</dt><dd className="mt-0.5"><AdCell utm={l.utm} names={names} /></dd></div>
      </dl>
      {l.items.length > 0 ? <ItemLines items={l.items} imgs={imgs} /> : <p className="text-[13px] text-zinc-500">Belum memilih produk.</p>}
      <div className="flex justify-between border-t border-zinc-200 pt-4 font-bold"><span>Subtotal keranjang</span><span className="tabular-nums">{l.subtotal ? rupiah(l.subtotal) : "-"}</span></div>
    </Drawer>
  );
}

export default async function LeadsPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string; r?: string }> }) {
  await connection();
  await requireAdmin("leads"); // data pribadi: cek admin di halaman juga, bukan hanya di layout
  const sp = await searchParams;
  const tab = TABS.some(([k]) => k === sp.status) ? (sp.status as string) : "open";
  const page = Math.max(1, Number(sp.page) || 1);
  const range: Range = sp.r && sp.r in RANGES ? (sp.r as Range) : "month";
  const conn = db();
  let res: Awaited<ReturnType<typeof queryLeads>>;
  let counts: Record<string, number>;
  let insights: Awaited<ReturnType<typeof leadInsights>>;
  try {
    res = await queryLeads(conn, { status: tab === "all" ? "" : tab, search: sp.q?.trim(), page, perPage: PER_PAGE, store: currentStore().id });
    counts = await leadCounts(conn, currentStore().id);
    insights = await leadInsights(conn, new Date(), { range, mediaUrl, store: currentStore().id });
  } catch (e) {
    // Tampilkan kode error database (tanpa detail koneksi) supaya penyebabnya bisa dilacak.
    const err = e as { code?: string; message?: string };
    return (
      <div>
        <h1 className="h1 mb-3">Calon Pembeli</h1>
        <p role="alert" className="rounded-[10px] bg-red-50 px-4 py-3 text-sm text-red-700">
          Data calon pembeli belum bisa dibaca. Muat ulang halaman; bila masih gagal, kirim kode ini ke tim teknis. Kode: {err.code ?? "unknown"}. {String(err.message ?? "").slice(0, 200)}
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
    <div className="flex flex-wrap gap-5">
      <div className="flex min-w-0 flex-[3_1_min(560px,100%)] flex-col gap-5">
        <div><h1 className="h1">Calon Pembeli</h1><p className="sub">Orang yang sudah mengisi nomor WhatsApp di checkout tapi belum menyelesaikan pesanan. Otomatis pindah ke &quot;Jadi beli&quot; saat order dengan nomor yang sama masuk.</p></div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs label="Filter status" value={tab} href={(k) => href({ status: k, page: undefined })} items={TABS.map(([k, l]) => [k, l, counts[k] ?? 0] as const)} />
          <SearchForm value={sp.q} placeholder="Cari nama, HP, alamat" label="Cari calon pembeli" keep={{ status: tab, r: range === "month" ? undefined : range }} />
        </div>
        <div className="tblbox">
          <table className="tbl stack">
            <thead><tr><th>Calon pembeli</th><th>Terakhir diisi</th><th>Keranjang</th><th className="text-right">Nilai</th><th>Lokasi</th><th>Status</th><th><span className="sr-only">Aksi</span></th></tr></thead>
            <tbody>
              {rows.map((l) => {
                const late = l.status === "open" && now - new Date(l.updated_at).getTime() > DAY;
                return (
                  <tr key={l.id}>
                    <td data-l="Pembeli"><div className="min-w-0"><div className="max-w-44 truncate font-semibold">{l.customer_name || "Tanpa nama"}</div><div className="code text-zinc-500">{l.customer_phone}</div></div></td>
                    <td data-l="Terakhir diisi" className="text-[13px] whitespace-nowrap"><div><div className={late ? "font-semibold text-red-700" : ""}>{ago(l.updated_at, now)}</div><div className="text-xs text-zinc-500">{shortDate(l.updated_at)}</div></div></td>
                    <td data-l="Keranjang"><Thumbs items={l.items} imgs={imgs} /></td>
                    <td data-l="Nilai" className="text-right font-semibold whitespace-nowrap tabular-nums">{l.subtotal ? rupiah(l.subtotal) : "-"}</td>
                    <td data-l="Lokasi" className="text-[13px]"><div className="min-w-0"><div className="max-w-40 truncate" title={l.district_label}>{l.district_label || <span className="text-zinc-500">Belum diisi</span>}</div>{!l.address && l.district_label && <div className="text-xs text-zinc-500">Alamat kosong</div>}<div className="mt-1 text-zinc-500"><AdSource utm={l.utm} names={names} /></div></div></td>
                    <td data-l="Status"><div><LeadPill status={l.status} />{l.order_code && <div className="code mt-1 text-zinc-500">{l.order_code}</div>}</div></td>
                    <td className="text-right"><QuickView l={l} imgs={imgs} names={names} /></td>
                  </tr>
                );
              })}
              {!rows.length && <tr><td colSpan={7} className="empty">{sp.q ? <>Tidak ada calon pembeli yang cocok dengan pencarian ini. <Link href={href({ q: undefined, page: undefined })} className="font-semibold text-accent underline">Hapus pencarian</Link></> : EMPTY[tab]}</td></tr>}
            </tbody>
          </table>
        </div>
        <Pager page={page} pages={pages} total={total} unit="calon pembeli" href={(p) => href({ page: p })} />
      </div>
      <div className="min-w-0 flex-[1_1_280px]"><LeadInsightsPanel d={insights} href={(r) => href({ r: r === "month" ? undefined : r, page: undefined })} /></div>
    </div>
  );
}
