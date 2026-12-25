import Link from "next/link";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin/session";
import { db } from "@/lib/db/server";
import { followupCounts, followupList } from "@/lib/customer/followup";
import { rupiah, wibLabel } from "@/lib/checkout/service";
import { StatusPill } from "@/components/admin-new/order-actions";
import { FollowupButton, MarkFollowup } from "@/components/admin-new/followup";
import { SearchForm, Tabs } from "@/components/admin-new/mate";
import { currentStore } from "@/lib/store/site";

export default async function FollowupPage({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string }> }) {
  await connection();
  await requireAdmin("orders");
  const sp = await searchParams;
  const sent = sp.tab === "sudah";
  const toko = currentStore().id;
  const q = sp.q?.trim() || undefined;
  const conn = db();
  const rows = await followupList(conn, { sent, store: toko, search: q });
  const counts = await followupCounts(conn, toko);
  const href = (tab: string, search = q) => {
    const p = new URLSearchParams({ ...(tab ? { tab } : {}), ...(search ? { q: search } : {}) }).toString();
    return `/admin/follow-up-akun${p ? `?${p}` : ""}`;
  };
  const tab = sent ? "sudah" : "";
  return (
    <>
      <div><h1 className="h1">Follow Up Akun</h1><p className="sub">Hubungi pembeli lewat WhatsApp supaya bisa masuk ke /akun dan melacak pesanannya. Pembeli baru mendapat link buat password (berlaku 3 hari), pembeli lama mendapat info login. Order 30 hari terakhir.</p></div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs label="Status follow up" value={tab} href={(k) => href(k)} items={[["", "Belum dihubungi", counts.open], ["sudah", "Sudah dihubungi", counts.sent]]} />
        <SearchForm value={q} placeholder="Cari nama, HP, kode order" label="Cari pembeli" keep={{ tab }} />
      </div>
      <div className="tblbox">
        <table className="tbl stack">
          <thead><tr><th>Pembeli</th><th>Akun</th><th>Order</th><th className="text-right">Total</th><th>Aksi</th></tr></thead>
          <tbody>
            {rows.map((o) => (
              <tr key={o.id}>
                <td data-l="Pembeli"><div className="min-w-0"><div className="font-semibold">{o.customer_name}</div><div className="code text-zinc-500">{o.customer_phone}</div></div></td>
                <td data-l="Akun"><div>
                  <span className={`badge ${o.has_password ? (o.last_login_at ? "b-ok" : "b-info") : o.has_account ? "b-mute" : "b-warn"}`}>{o.has_password ? (o.last_login_at ? "Aktif" : "Sudah buat password") : o.has_account ? "Belum buat password" : "Belum ada akun"}</span>
                  {o.has_password && o.last_login_at && <div className="mt-1 text-xs text-zinc-500">Masuk {wibLabel(o.last_login_at)}</div>}
                </div></td>
                <td data-l="Order"><div><Link href={`/admin/order/${o.id}`} className="code font-medium whitespace-nowrap hover:text-accent">{o.order_code}</Link><div className="text-xs whitespace-nowrap text-zinc-500">{wibLabel(o.created_at)}</div></div></td>
                <td data-l="Total" className="text-right"><div><div className="font-semibold whitespace-nowrap tabular-nums">{rupiah(o.total)}</div><div className="mt-1"><StatusPill status={o.payment_status} /></div></div></td>
                <td>
                  {sent && o.access_sent_at && <div className="mb-1.5 text-xs text-zinc-500">Dihubungi {wibLabel(o.access_sent_at)}</div>}
                  <div className="flex flex-wrap items-start gap-2"><FollowupButton orderId={o.id} sent={sent} small /><MarkFollowup orderId={o.id} sent={sent} /></div>
                </td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={5} className="empty">{q ? <>Tidak ada pembeli yang cocok dengan pencarian ini. <Link href={href(tab, "")} className="font-semibold text-accent underline">Hapus pencarian</Link></> : sent ? "Belum ada yang dihubungi. Mulai dari tab Belum dihubungi." : "Semua pembeli sudah dihubungi. Order baru akan muncul di sini."}</td></tr>}
          </tbody>
        </table>
      </div>
      {rows.length === 100 && <p className="text-[13px] text-zinc-500">Menampilkan 100 order terbaru. Pakai pencarian untuk order yang lebih lama.</p>}
    </>
  );
}
