import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin/session";
import Link from "next/link";
import { db } from "@/lib/db/server";
import { orderStats, queryOrders } from "@/lib/checkout/orders";
import { payLabel, rupiah, wibLabel } from "@/lib/checkout/service";
import { adSource } from "@/lib/checkout/ad-source";
import { accountLabel, accountOf, adInfoForOrders, nameOr, type AdInfo } from "@/lib/checkout/ad-names";
import { StatusPill } from "@/components/admin/order-actions";
import { STORE_LIST, STORES, storeById } from "@/lib/store/site";

const TABS: [string, string][] = [["", "Semua"], ["paid", "Lunas"], ["cod", "COD"], ["pending", "Menunggu"], ["failed", "Gagal/Expired"]];
const PER_PAGE = 30;

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string; toko?: string }> }) {
  await connection();
  await requireAdmin("orders"); // data pembeli: cek admin di halaman juga, bukan hanya di layout
  const sp = await searchParams;
  const status = TABS.some(([k]) => k === sp.status) ? (sp.status ?? "") : "";
  const page = Math.max(1, Number(sp.page) || 1);
  const toko = sp.toko && STORES[sp.toko] ? sp.toko : "";
  const conn = db();
  const st = await orderStats(conn, new Date(), toko);
  const { total, rows } = await queryOrders(conn, { status, search: sp.q?.trim(), page, perPage: PER_PAGE, store: toko });
  const names = await adInfoForOrders(conn, rows.map((r) => r.utm));
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const href = (o: Record<string, string | number | undefined>) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries({ status, q: sp.q, toko, ...o })) if (v) q.set(k, String(v));
    const s = q.toString();
    return `/admin/order${s ? `?${s}` : ""}`;
  };
  const stats: [string, string][] = [
    ["Order hari ini", String(st.today)], ["Lunas", String(st.paid)], ["COD", String(st.cod)],
    ["Menunggu bayar", String(st.pending)], ["Omzet (lunas + COD)", rupiah(st.revenue)],
  ];

  return (
    <div>
      <div className="mb-5"><h1 className="text-2xl font-bold">Order</h1><p className="text-sm text-zinc-500">30 hari terakhir</p></div>
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-5">
        {stats.map(([l, v], i) => (
          <div key={l} className={`rounded-xl border p-4 ${i === 4 ? "border-brand/30 bg-brand/5" : "border-zinc-200 bg-white"}`}>
            <div className="text-xs text-zinc-500">{l}</div><div className="mt-1 text-xl font-semibold">{v}</div>
          </div>
        ))}
      </div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <nav className="flex flex-wrap gap-1" aria-label="Filter status">
          {TABS.map(([k, l]) => (
            <Link key={k} href={href({ status: k, page: undefined })} aria-current={status === k ? "page" : undefined}
              className={`rounded-md px-3 py-1.5 text-sm ${status === k ? "bg-brand/10 font-medium text-brand" : "text-zinc-600 hover:bg-zinc-100"}`}>{l}</Link>
          ))}
        </nav>
        <form className="flex gap-2">
          {status && <input type="hidden" name="status" value={status} />}
          <select name="toko" defaultValue={toko} aria-label="Toko" className="inp w-48">
            <option value="">Semua toko</option>
            {STORE_LIST.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
          <input name="q" defaultValue={sp.q} placeholder="Cari kode, nama, HP, resi, campaign" aria-label="Cari order" className="inp w-64" />
          <button className="btn-2">Cari</button>
        </form>
      </div>
      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-zinc-50 text-left text-zinc-600">
            <tr><th className="p-3">Order</th><th className="p-3">Toko</th><th className="p-3">Tanggal</th><th className="p-3">Pembeli</th><th className="p-3">Produk</th><th className="p-3">Total</th><th className="p-3">Bayar</th><th className="p-3">Kurir / Resi</th><th className="p-3">Kirim</th><th className="p-3">Sumber iklan</th></tr>
          </thead>
          <tbody>
            {rows.map((o) => (
              <tr key={o.id} className="border-t border-zinc-100 align-top hover:bg-zinc-50">
                <td className="p-3 whitespace-nowrap"><Link href={`/admin/order/${o.id}`} className="font-medium hover:text-brand">{o.order_code}</Link></td>
                <td className="p-3 whitespace-nowrap text-xs">{storeById(o.store_id).label}</td>
                <td className="p-3 whitespace-nowrap">{wibLabel(o.created_at)}</td>
                <td className="p-3">{o.customer_name}<div className="text-xs text-zinc-500">{o.customer_phone}</div></td>
                <td className="max-w-xs p-3">{o.items.map((it) => `${it.name} x${it.qty}`).join(", ")}</td>
                <td className="p-3 whitespace-nowrap">{rupiah(o.total)}</td>
                <td className="p-3"><StatusPill status={o.payment_status} /><div className="mt-1 text-xs text-zinc-500">{o.payment_type ? payLabel(o.payment_type) : ""}</div></td>
                <td className="p-3">{o.courier_label}<div className="text-xs text-zinc-500">{o.resi || "-"}</div></td>
                <td className="p-3">{o.shipping_status || "-"}</td>
                <td className="max-w-[16rem] p-3 text-xs"><AdCell utm={o.utm} names={names} /></td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={10} className="p-6 text-center text-zinc-500">Belum ada order.</td></tr>}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="mt-4 flex items-center gap-3 text-sm">
          {page > 1 && <Link className="btn-2" href={href({ page: page - 1 })}>← Sebelumnya</Link>}
          <span>Halaman {page} dari {pages} ({total} order)</span>
          {page < pages && <Link className="btn-2" href={href({ page: page + 1 })}>Berikutnya →</Link>}
        </div>
      )}
    </div>
  );
}

function AdCell({ utm, names }: { utm: Record<string, string> | null; names: Map<string, AdInfo> }) {
  const ad = adSource(utm);
  const acc = accountOf(names, utm);
  if (!ad) return <span className="text-zinc-400">Organik / langsung</span>;
  return (
    <div className="space-y-0.5 break-all">
      <div className="font-medium">{ad.platform}</div>
      {acc && <div><span className="text-zinc-500">Akun:</span> {accountLabel(acc)}</div>}
      <div><span className="text-zinc-500">C:</span> {nameOr(names, ad.campaign)}</div>
      <div><span className="text-zinc-500">S:</span> {nameOr(names, ad.adset)}</div>
      <div><span className="text-zinc-500">A:</span> {nameOr(names, ad.ad)}</div>
    </div>
  );
}
