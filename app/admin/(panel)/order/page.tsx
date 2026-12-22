import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin/session";
import Link from "next/link";
import { db } from "@/lib/db/server";
import { orderStats, queryOrders, type OrderRow } from "@/lib/checkout/orders";
import { payLabel, rupiah } from "@/lib/checkout/service";
import { adInfoForOrders, accountLabel, accountOf, type AdInfo } from "@/lib/checkout/ad-names";
import { adSource } from "@/lib/checkout/ad-source";
import { waLink } from "@/lib/checkout/leads";
import { itemImages, orderInsights, RANGES, type Range } from "@/lib/admin/order-insights";
import { mediaUrl } from "@/lib/store/media";
import { AdCell } from "@/components/admin/ad-cell";
import { OrderInsightsPanel } from "@/components/admin/order-insights-panel";
import { STORE_LIST, STORES, storeById } from "@/lib/store/site";

const TABS: [string, string][] = [["", "Semua"], ["paid", "Lunas"], ["cod", "COD"], ["pending", "Menunggu"], ["failed", "Gagal/Expired"]];
const PER_PAGE = 30;

/** Status bayar: ikon + warna, terbaca tanpa bergantung warna saja. */
const STATUS: Record<string, [string, string, string]> = {
  paid: ["Lunas", "bg-emerald-50 text-emerald-700", "M5 12l4 4 10-10"],
  cod: ["COD", "bg-sky-50 text-sky-700", "M3 7h13v10H3z M16 10h3l2 3v4h-5"],
  pending: ["Menunggu", "bg-amber-50 text-amber-700", "M12 7v5l3 2 M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z"],
  failed: ["Gagal", "bg-rose-50 text-rose-700", "M6 6l12 12 M18 6L6 18"],
  refunded: ["Refund", "bg-zinc-100 text-zinc-600", "M4 9h11a5 5 0 0 1 0 10H9 M4 9l4-4 M4 9l4 4"],
};
function StatusBadge({ status }: { status: string }) {
  const [label, cls, d] = STATUS[status] ?? [status, "bg-zinc-100 text-zinc-600", "M12 12h0"];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ${cls}`}>
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
      {label}
    </span>
  );
}

const AVATAR = ["bg-rose-100 text-rose-700", "bg-sky-100 text-sky-700", "bg-amber-100 text-amber-800", "bg-emerald-100 text-emerald-700", "bg-violet-100 text-violet-700"];
function Avatar({ name }: { name: string }) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const ini = ((parts[0]?.[0] ?? "?") + (parts[1]?.[0] ?? "")).toUpperCase();
  const c = AVATAR[[...name].reduce((a, ch) => a + ch.charCodeAt(0), 0) % AVATAR.length];
  return <span aria-hidden="true" className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-semibold ${c}`}>{ini}</span>;
}

const shortDate = (d: Date) => new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(d));
const isCod = (o: OrderRow) => o.payment_status === "cod" || o.payment_type === "cod";

/** Foto produk dari katalog (URL Supabase publik), atau dua huruf nama bila tidak ada foto. */
function Pic({ src, name, size, className }: { src?: string; name: string; size: number; className: string }) {
  if (!src) return <span aria-hidden="true" className={`grid place-items-center text-[10px] font-medium text-zinc-500 ${className}`}>{name.slice(0, 2)}</span>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={name} width={size} height={size} loading="lazy" className={`object-cover ${className}`} />;
}

function Thumbs({ o, imgs }: { o: OrderRow; imgs: Map<string, string> }) {
  const shown = o.items.slice(0, 3);
  return (
    <div className="flex items-center" title={o.items.map((i) => `${i.name} x${i.qty}`).join(", ")}>
      {shown.map((it, i) => <Pic key={i} src={imgs.get(it.id)} name={it.name} size={32} className="-ml-1.5 h-8 w-8 rounded-lg border-2 border-white bg-zinc-100 first:ml-0" />)}
      {o.items.length > 3 && <span className="ml-1 text-xs text-zinc-500">+{o.items.length - 3}</span>}
    </div>
  );
}

/** Pratinjau cepat (popover bawaan browser, tanpa JS): pembeli, barang, total, sumber iklan. */
function QuickView({ o, imgs, names }: { o: OrderRow; imgs: Map<string, string>; names: Map<string, AdInfo> }) {
  const id = `qv-${o.id}`;
  return (
    <>
      <button type="button" popoverTarget={id} aria-label={`Pratinjau ${o.order_code}`}
        className="grid h-8 w-8 place-items-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-brand">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></svg>
      </button>
      <div id={id} popover="auto" className="qv m-auto w-[min(92vw,26rem)] rounded-2xl border border-zinc-200 bg-white p-0 text-left text-sm shadow-2xl backdrop:bg-zinc-900/30">
        <div className="flex items-center gap-3 border-b border-zinc-100 p-4">
          <Avatar name={o.customer_name} />
          <div className="min-w-0 flex-1">
            <div className="truncate font-semibold">{o.customer_name}</div>
            <div className="text-xs text-zinc-500">{o.customer_phone}{o.customer_email ? ` · ${o.customer_email}` : ""}</div>
          </div>
          <button type="button" popoverTarget={id} popoverTargetAction="hide" aria-label="Tutup" className="grid h-8 w-8 place-items-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        <div className="space-y-4 p-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-medium">{o.order_code}</span><StatusBadge status={o.payment_status} />
            <span className="text-zinc-500">{storeById(o.store_id).label} · {shortDate(o.created_at)}</span>
          </div>
          <ul className="space-y-2">
            {o.items.map((it, i) => (
              <li key={i} className="flex items-center gap-3">
                <Pic src={imgs.get(it.id)} name={it.name} size={40} className="h-10 w-10 shrink-0 rounded-lg bg-zinc-100" />
                <span className="min-w-0 flex-1"><span className="line-clamp-2">{it.name}</span><span className="text-xs text-zinc-500">x{it.qty}</span></span>
                <span className="tabular-nums">{rupiah(it.price * it.qty)}</span>
              </li>
            ))}
          </ul>
          <dl className="space-y-1 border-t border-zinc-100 pt-3 text-xs">
            <div className="flex justify-between"><dt className="text-zinc-500">Ongkir · {o.courier_label || "-"}</dt><dd className="tabular-nums">{rupiah(o.shipping_cost)}</dd></div>
            <div className="flex justify-between text-sm font-semibold"><dt>Total</dt><dd className="tabular-nums">{rupiah(o.total)}</dd></div>
            <div className="flex justify-between"><dt className="text-zinc-500">Bayar</dt><dd>{o.payment_type ? payLabel(o.payment_type) : "-"}</dd></div>
            <div className="flex justify-between"><dt className="text-zinc-500">Resi</dt><dd>{o.resi || "-"}</dd></div>
          </dl>
          <div className="rounded-xl bg-zinc-50 p-3 text-xs"><AdCell utm={o.utm} names={names} /></div>
        </div>
        <div className="flex gap-2 border-t border-zinc-100 p-4">
          <Link href={`/admin/order/${o.id}`} className="btn flex-1 text-center">Buka detail</Link>
          {o.customer_phone && <a href={waLink(o.customer_phone)} target="_blank" rel="noreferrer" className="btn-2 flex-1 text-center">WhatsApp</a>}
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

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string; toko?: string; r?: string }> }) {
  await connection();
  await requireAdmin("orders"); // data pembeli: cek admin di halaman juga, bukan hanya di layout
  const sp = await searchParams;
  const status = TABS.some(([k]) => k === sp.status) ? (sp.status ?? "") : "";
  const page = Math.max(1, Number(sp.page) || 1);
  const toko = sp.toko && STORES[sp.toko] ? sp.toko : "";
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
    for (const [k, v] of Object.entries({ status, q: sp.q, toko, r: range === "month" ? undefined : range, ...o })) if (v) q.set(k, String(v));
    return q.toString();
  };
  const href = (o: Record<string, string | number | undefined>) => { const s = params(o); return `/admin/order${s ? `?${s}` : ""}`; };
  const exportHref = `/admin/order/ekspor?${params({ page: undefined, r: undefined })}`;

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
      <div className="min-w-0">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Order</h1>
            <p className="mt-1 text-sm text-zinc-500">{st.today} order hari ini · {total} order {status || toko || sp.q ? "sesuai filter" : "total"}</p>
          </div>
          <a href={exportHref} className="btn-2 inline-flex items-center gap-2" download>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4v11 M7 10l5 5 5-5 M4 20h16" /></svg>
            Ekspor CSV
          </a>
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-2">
          <nav className="flex flex-wrap gap-1.5" aria-label="Filter status">
            {TABS.map(([k, l]) => (
              <Link key={k} href={href({ status: k, page: undefined })} aria-current={status === k ? "page" : undefined}
                className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${status === k ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-200 text-zinc-600 hover:border-zinc-300 hover:bg-zinc-50"}`}>{l}</Link>
            ))}
          </nav>
          <form className="ml-auto flex flex-wrap gap-2">
            {status && <input type="hidden" name="status" value={status} />}
            {range !== "month" && <input type="hidden" name="r" value={range} />}
            <select name="toko" defaultValue={toko} aria-label="Toko" className="inp w-40 rounded-full">
              <option value="">Semua toko</option>
              {STORE_LIST.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
            <input name="q" type="search" defaultValue={sp.q} placeholder="Cari kode, nama, HP, resi" aria-label="Cari order" className="inp w-56 rounded-full" />
            <button className="btn-2 rounded-full">Cari</button>
          </form>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-zinc-200">
          <table className="w-full text-sm">
            <thead className="text-left text-xs font-medium text-zinc-500">
              <tr className="border-b border-zinc-200">
                <th className="px-4 py-3 font-medium">Order</th><th className="px-3 py-3 font-medium">Pelanggan</th><th className="px-3 py-3 font-medium">Tipe</th>
                <th className="px-3 py-3 font-medium">Status</th><th className="px-3 py-3 font-medium">Produk</th><th className="px-3 py-3 text-right font-medium">Total</th>
                <th className="px-3 py-3 font-medium">Tanggal</th><th className="px-3 py-3 font-medium">Sumber</th><th className="px-2 py-3"><span className="sr-only">Aksi</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.id} className="border-t border-zinc-100 transition-colors first:border-t-0 hover:bg-zinc-50/70">
                  <td className="px-4 py-3 whitespace-nowrap">
                    <Link href={`/admin/order/${o.id}`} className="font-medium hover:text-brand">{o.order_code}</Link>
                    <div className="text-xs text-zinc-400">{storeById(o.store_id).label}</div>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2.5"><Avatar name={o.customer_name} />
                      <div className="min-w-0"><div className="max-w-[11rem] truncate font-medium">{o.customer_name}</div><div className="text-xs text-zinc-500">{o.customer_phone}</div></div>
                    </div>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap text-zinc-600">{isCod(o) ? "COD" : "Transfer"}</td>
                  <td className="px-3 py-3"><StatusBadge status={o.payment_status} />{o.resi && <div className="mt-1 text-[11px] text-zinc-500">Resi {o.resi}</div>}</td>
                  <td className="px-3 py-3"><Thumbs o={o} imgs={imgs} /></td>
                  <td className="px-3 py-3 text-right font-medium whitespace-nowrap tabular-nums">{rupiah(o.total)}</td>
                  <td className="px-3 py-3 whitespace-nowrap text-zinc-600">{shortDate(o.created_at)}</td>
                  <td className="px-3 py-3 text-xs"><Source utm={o.utm} names={names} /></td>
                  <td className="px-2 py-3"><QuickView o={o} imgs={imgs} names={names} /></td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={9} className="p-10 text-center text-zinc-500">Belum ada order.</td></tr>}
            </tbody>
          </table>
        </div>
        {pages > 1 && (
          <div className="mt-4 flex items-center justify-between gap-3 text-sm">
            <span className="text-zinc-500">Halaman {page} dari {pages}</span>
            <div className="flex gap-2">
              {page > 1 && <Link className="btn-2" href={href({ page: page - 1 })}>← Sebelumnya</Link>}
              {page < pages && <Link className="btn-2" href={href({ page: page + 1 })}>Berikutnya →</Link>}
            </div>
          </div>
        )}
      </div>
      <OrderInsightsPanel d={insights} href={(r) => href({ r: r === "month" ? undefined : r, page: undefined })} />
    </div>
  );
}
