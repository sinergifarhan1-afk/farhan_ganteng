import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin/session";
import Link from "next/link";
import { db } from "@/lib/db/server";
import { orderCounts, orderStats, queryOrders, type OrderRow } from "@/lib/checkout/orders";
import { payLabel, rupiah } from "@/lib/checkout/service";
import { adInfoForOrders, type AdInfo } from "@/lib/checkout/ad-names";
import { waLink } from "@/lib/checkout/leads";
import { itemImages, orderInsights, RANGES, type Range } from "@/lib/admin/order-insights";
import { mediaUrl } from "@/lib/store/media";
import { AdCell, AdSource } from "@/components/admin-new/ad-cell";
import { OrderInsightsPanel } from "@/components/admin-new/order-insights-panel";
import { Drawer, ItemLines, Pager, SearchForm, shortDate, Tabs, Thumbs } from "@/components/admin-new/mate";
import { StatusPill } from "@/components/admin-new/order-actions";
import { currentStore } from "@/lib/store/site";

const TABS: [string, string][] = [["", "Semua"], ["paid", "Lunas"], ["cod", "COD"], ["pending", "Menunggu"], ["failed", "Gagal"]];
const PER_PAGE = 30;

const isCod = (o: OrderRow) => o.payment_status === "cod" || o.payment_type === "cod";

/** Pratinjau cepat: pembeli, barang, total, sumber iklan. */
function QuickView({ o, imgs, names }: { o: OrderRow; imgs: Map<string, string>; names: Map<string, AdInfo> }) {
  return (
    <Drawer id={`qv-${o.id}`} name={o.order_code} title={o.customer_name} sub={<><span className="code">{o.customer_phone}</span>{o.customer_email && <><br />{o.customer_email}</>}</>}
      footer={<><Link href={`/admin/order/${o.id}`} className="btn">Buka detail</Link>{o.customer_phone && <a href={waLink(o.customer_phone)} target="_blank" rel="noreferrer" className="btn-2">WhatsApp</a>}</>}>
      <div className="flex flex-wrap items-center gap-2"><span className="code">{o.order_code}</span><StatusPill status={o.payment_status} /><span className="text-xs text-zinc-500">{shortDate(o.created_at)}</span></div>
      <ItemLines items={o.items} imgs={imgs} />
      <dl className="space-y-1.5 border-t border-zinc-200 pt-4 text-[13px]">
        <div className="flex justify-between gap-3"><dt className="text-zinc-500">Ongkir {o.courier_label}</dt><dd className="tabular-nums">{rupiah(o.shipping_cost)}</dd></div>
        <div className="flex justify-between gap-3 text-sm font-bold"><dt>Total</dt><dd className="tabular-nums">{rupiah(o.total)}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-zinc-500">Bayar</dt><dd>{o.payment_type ? payLabel(o.payment_type) : "-"}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-zinc-500">Resi</dt><dd className="code">{o.resi || "-"}</dd></div>
      </dl>
      <div><h3 className="mb-1.5 text-xs font-semibold text-zinc-500">Sumber</h3><div className="text-[13px]"><AdCell utm={o.utm} names={names} /></div></div>
    </Drawer>
  );
}

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string; toko?: string; r?: string }> }) {
  await connection();
  await requireAdmin("orders"); // data pembeli: cek admin di halaman juga, bukan hanya di layout
  const sp = await searchParams;
  const status = TABS.some(([k]) => k === sp.status) ? (sp.status ?? "") : "";
  const page = Math.max(1, Number(sp.page) || 1);
  const toko = currentStore().id; // tiap domain hanya melihat order tokonya sendiri
  const range: Range = sp.r && sp.r in RANGES ? (sp.r as Range) : "month";
  const conn = db();
  const st = await orderStats(conn, new Date(), toko);
  const { total, rows } = await queryOrders(conn, { status, search: sp.q?.trim(), page, perPage: PER_PAGE, store: toko });
  const names = await adInfoForOrders(conn, rows.map((r) => r.utm));
  const imgs = await itemImages(conn, rows.flatMap((r) => r.items.map((i) => i.id)), mediaUrl);
  const insights = await orderInsights(conn, new Date(), { store: toko, range, mediaUrl });
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const params = (o: Record<string, string | number | undefined>) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries({ status, q: sp.q, r: range === "month" ? undefined : range, ...o })) if (v) q.set(k, String(v));
    return q.toString();
  };
  const href = (o: Record<string, string | number | undefined>) => { const s = params(o); return `/admin/order${s ? `?${s}` : ""}`; };
  const exportHref = `/admin/order/ekspor?${params({ page: undefined, r: undefined })}`;

  const counts = await orderCounts(conn, toko);
  const filtered = !!(status || sp.q);

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h1 className="h1">Order</h1><p className="sub">{st.today} order masuk hari ini.</p></div>
        <a href={exportHref} className="btn-2" download>Ekspor CSV</a>
      </div>
      <OrderInsightsPanel d={insights} href={(r) => href({ r: r === "month" ? undefined : r, page: undefined })} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs label="Filter status" value={status} href={(k) => href({ status: k, page: undefined })} items={TABS.map(([k, l]) => [k, l, counts[k] ?? 0] as const)} />
        <SearchForm value={sp.q} placeholder="Cari kode, nama, HP, resi" label="Cari order" keep={{ status, r: range === "month" ? undefined : range }} />
      </div>
      <div className="tblbox">
        <table className="tbl stack">
          <thead><tr><th>Order</th><th>Pelanggan</th><th>Status</th><th>Produk</th><th className="text-right">Total</th><th>Tanggal</th><th>Sumber</th><th><span className="sr-only">Aksi</span></th></tr></thead>
          <tbody>
            {rows.map((o) => (
              <tr key={o.id}>
                <td data-l="Order" className="whitespace-nowrap"><Link href={`/admin/order/${o.id}`} className="code font-medium hover:text-accent">{o.order_code}</Link></td>
                <td data-l="Pelanggan"><div className="min-w-0"><div className="max-w-44 truncate font-semibold">{o.customer_name}</div><div className="code text-zinc-500">{o.customer_phone}</div></div></td>
                <td data-l="Status"><div><StatusPill status={o.payment_status} />{o.resi && <div className="code mt-1 text-zinc-500">{o.resi}</div>}</div></td>
                <td data-l="Produk"><Thumbs items={o.items} imgs={imgs} /></td>
                <td data-l="Total" className="text-right font-semibold whitespace-nowrap tabular-nums"><div>{rupiah(o.total)}<div className="text-xs font-normal text-zinc-500">{isCod(o) ? "COD" : "Transfer"}</div></div></td>
                <td data-l="Tanggal" className="text-[13px] whitespace-nowrap text-zinc-600">{shortDate(o.created_at)}</td>
                <td data-l="Sumber"><AdSource utm={o.utm} names={names} /></td>
                <td className="text-right"><QuickView o={o} imgs={imgs} names={names} /></td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={8} className="empty">{filtered ? <>Tidak ada order yang cocok dengan filter ini. <Link href={href({ status: undefined, q: undefined, page: undefined })} className="font-semibold text-accent underline">Hapus filter</Link></> : "Belum ada order. Order baru dari toko akan muncul di sini."}</td></tr>}
          </tbody>
        </table>
      </div>
      <Pager page={page} pages={pages} total={total} unit="order" href={(p) => href({ page: p })} />
    </>
  );
}
