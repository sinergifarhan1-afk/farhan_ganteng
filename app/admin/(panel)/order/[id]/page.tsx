import { adSource } from "@/lib/checkout/ad-source";
import { accountLabel, accountOf, adInfoForOrders } from "@/lib/checkout/ad-names";
import { connection } from "next/server";
import { currentStore, DEFAULT_STORE_ID } from "@/lib/store/site";
import { requireAdmin } from "@/lib/admin/session";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db/server";
import { getCheckoutSettings } from "@/lib/checkout/config";
import { loadCheckoutSecrets } from "@/lib/checkout/secrets";
import { getOrder } from "@/lib/checkout/orders";
import { payLabel, rupiah, SHIP_LOCK, wibLabel } from "@/lib/checkout/service";
import { OrderActions, StatusPill } from "@/components/admin/order-actions";
import { FollowupButton } from "@/components/admin/followup";
import { ScsCard } from "@/components/admin/scs-card";
import { scsRow } from "@/lib/scs/push";
import { customerByPhone } from "@/lib/customer/account";
import NewPage from "@/components/admin-new/pages/order-detail";

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  if (currentStore().newAdmin) return <NewPage params={params} />;
  await connection();
  await requireAdmin("orders"); // data pembeli: cek admin di halaman juga, bukan hanya di layout
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const conn = db();
  const o = await getOrder(conn, id);
  if (!o || String(o.store_id || DEFAULT_STORE_ID) !== currentStore().id) notFound(); // order toko lain tidak bisa dibuka dari domain ini
  const settings = await getCheckoutSettings(conn);
  const acc = await customerByPhone(conn, String(o.store_id || "reglow"), o.customer_phone);
  const scs = await scsRow(conn, o.id);
  const scsKey = !!(await loadCheckoutSecrets(conn)).scsKey;
  const wa = o.customer_phone.replace(/^0/, "62");
  const lines: [string, number][] = [
    ...o.items.map((it) => [`${it.sku ? `[${it.sku}] ` : ""}${it.name} x${it.qty}`, it.price * it.qty] as [string, number]),
    [`Ongkir ${o.courier_label}`, o.shipping_cost],
  ];
  if (o.voucher_product) lines.push(["Voucher Produk", -o.voucher_product]);
  if (o.voucher_shipping) lines.push(["Voucher Ongkir", -o.voucher_shipping]);
  if (o.service_fee) lines.push(["Biaya Layanan", o.service_fee]);
  if (o.other_fee) lines.push(["Biaya Lainnya", o.other_fee]);
  if (o.points_used) lines.push(["Tukar Poin", -o.points_used]);
  const utm = Object.entries(o.utm ?? {});
  const ad = adSource(o.utm);
  const info = ad ? await adInfoForOrders(conn, [o.utm]) : new Map();
  const adAcc = accountOf(info, o.utm);
  const level = (v: string) => {
    const n = info.get(v.trim())?.name;
    return n ? <>{n}<span className="block text-xs font-normal text-zinc-400">ID {v}</span></> : <>{v}</>;
  };

  return (
    <div className="max-w-5xl">
      <Link href="/admin/order" className="text-sm text-zinc-500 hover:text-brand">← Semua order</Link>
      <div className="mb-5 mt-2 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{o.order_code}</h1><StatusPill status={o.payment_status} />
        <span className="text-sm text-zinc-500">{wibLabel(o.created_at)} · {rupiah(o.total)}</span>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <section className="card">
          <h2 className="mb-2 font-semibold">Pembeli</h2>
          <p className="font-medium">{o.customer_name}</p>
          <p><a className="text-brand underline" href={`https://wa.me/${wa}`} target="_blank" rel="noopener">{o.customer_phone}</a></p>
          {o.customer_email && <p className="text-sm">{o.customer_email}</p>}
          <p className="mt-2 whitespace-pre-line text-sm">{o.address}</p>
          <p className="text-sm text-zinc-600">{o.district_label}</p>
          {o.note && <p className="mt-2 text-sm italic">Catatan: {o.note}</p>}
          <div className="mt-3 border-t border-zinc-100 pt-3 text-sm">
            <p className="font-medium">Akun lacak pesanan</p>
            <p className="mb-2 text-zinc-600">{acc ? (acc.must_change ? "Belum buat password" : acc.last_login_at ? `Terakhir masuk ${wibLabel(acc.last_login_at)}` : "Sudah buat password") : "Belum ada akun"}{o.access_sent_at ? ` · dihubungi ${wibLabel(o.access_sent_at)}` : ""}</p>
            <FollowupButton orderId={o.id} sent={!!o.access_sent_at} small />
          </div>
        </section>
        <section className="card">
          <h2 className="mb-2 font-semibold">Rincian</h2>
          <table className="w-full text-sm"><tbody>
            {lines.map(([l, v], i) => <tr key={i}><td className="py-1 pr-2">{l}</td><td className="py-1 text-right whitespace-nowrap">{v < 0 ? `-${rupiah(-v)}` : rupiah(v)}</td></tr>)}
            <tr className="border-t border-zinc-200 font-semibold"><td className="py-1">Total</td><td className="py-1 text-right">{rupiah(o.total)}</td></tr>
          </tbody></table>
          <p className="mt-2 text-sm">Metode bayar: {o.payment_type ? payLabel(o.payment_type) : "-"}{o.paid_at ? ` · lunas ${wibLabel(o.paid_at)}` : ""}</p>
          {currentStore().paymentProof && o.payment_status === "paid" && (
            <a className="btn-2 mt-3 inline-block" href={`/admin/order/${o.id}/bukti-bayar`} target="_blank" rel="noopener">Unduh bukti bayar (PNG)</a>
          )}
        </section>
        <section className="card">
          <h2 className="mb-2 font-semibold">Pengiriman</h2>
          <p className="text-sm">No. order Lincah: {o.lincah_no_order || "-"}<br />Resi: <strong>{o.resi || "-"}</strong><br />Status: {o.shipping_status || "-"}</p>
          {o.lincah_order_id === SHIP_LOCK && (
            <p role="alert" className="mt-2 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800">
              Pembuatan pengiriman Lincah terhenti di tengah jalan. Cek dashboard Lincah dulu; bila belum ada, coba lagi setelah 2 menit.
            </p>
          )}
          <OrderActions id={o.id} resi={o.resi} shippingStatus={o.shipping_status} paid={o.payment_status === "paid"}
            lincah={settings.shipping_provider === "lincah"} shipped={!!o.lincah_order_id && o.lincah_order_id !== SHIP_LOCK} online={!!o.snap_token} />
          {(scsKey || scs) && (
            <ScsCard id={o.id} state={scs?.state ?? null} canSend={scsKey && (o.payment_status === "cod" || o.payment_status === "paid")}
              info={scs ? (scs.state === "sent" ? [scs.sent_at ? wibLabel(scs.sent_at) : "", scs.scs_status ? `status awal: ${scs.scs_status}` : ""].filter(Boolean).join(" · ") : scs.error) : ""} />
          )}
        </section>
      </div>
      {utm.length > 0 && (
        <section className="card mt-4"><h2 className="mb-2 font-semibold">Sumber Traffic</h2>
          {ad && (
            <dl className="mb-3 grid grid-cols-[7rem_1fr] gap-x-3 gap-y-1 text-sm">
              <dt className="text-zinc-500">Platform</dt><dd>{ad.platform}</dd>
              <dt className="text-zinc-500">Akun iklan</dt><dd className="break-all font-medium">{adAcc ? <>{accountLabel(adAcc)}<span className="block text-xs font-normal text-zinc-400">ID {adAcc.id}</span></> : "-"}</dd>
              <dt className="text-zinc-500">Campaign</dt><dd className="break-all font-medium">{level(ad.campaign)}</dd>
              <dt className="text-zinc-500">Ad set</dt><dd className="break-all font-medium">{level(ad.adset)}</dd>
              <dt className="text-zinc-500">Ad</dt><dd className="break-all font-medium">{level(ad.ad)}</dd>
            </dl>
          )}
          <details className="text-sm"><summary className="cursor-pointer text-zinc-500">Data UTM lengkap</summary>
            <ul className="mt-1">{utm.map(([k, v]) => <li key={k}><code className="text-xs">{k}</code> {String(v)}</li>)}</ul></details></section>
      )}
      <section className="card mt-4"><h2 className="mb-2 font-semibold">Log</h2><pre className="whitespace-pre-wrap text-xs">{o.log || "-"}</pre></section>
    </div>
  );
}
