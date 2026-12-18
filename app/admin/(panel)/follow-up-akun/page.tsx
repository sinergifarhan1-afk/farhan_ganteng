import Link from "next/link";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin/session";
import { db } from "@/lib/db/server";
import { followupList } from "@/lib/customer/followup";
import { rupiah, wibLabel } from "@/lib/checkout/service";
import { StatusPill } from "@/components/admin/order-actions";
import { FollowupButton, MarkFollowup } from "@/components/admin/followup";
import { STORE_LIST, STORES, storeById } from "@/lib/store/site";

export default async function FollowupPage({ searchParams }: { searchParams: Promise<{ tab?: string; toko?: string }> }) {
  await connection();
  await requireAdmin("orders");
  const sp = await searchParams;
  const sent = sp.tab === "sudah";
  const toko = sp.toko && STORES[sp.toko] ? sp.toko : "";
  const rows = await followupList(db(), { sent, store: toko || undefined });
  const href = (tab: string) => `/admin/follow-up-akun?${new URLSearchParams({ ...(tab ? { tab } : {}), ...(toko ? { toko } : {}) })}`;
  return (
    <div>
      <div className="mb-5">
        <h1 className="text-2xl font-bold">Follow Up Akun</h1>
        <p className="text-sm text-zinc-600">Hubungi pembeli lewat WhatsApp agar bisa masuk ke <strong>/akun</strong> dan melacak pesanannya. &quot;Kirim WhatsApp&quot; membuka WhatsApp dengan pesan siap kirim: pembeli baru mendapat link buat password (berlaku 3 hari), pembeli lama mendapat info login. Order 30 hari terakhir.</p>
      </div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <nav className="flex gap-1" aria-label="Status follow up">
          {[["", "Belum dihubungi"], ["sudah", "Sudah dihubungi"]].map(([k, l]) => (
            <Link key={k} href={href(k)} aria-current={(sent ? "sudah" : "") === k ? "page" : undefined}
              className={`rounded-md px-3 py-1.5 text-sm ${(sent ? "sudah" : "") === k ? "bg-brand/10 font-medium text-brand" : "text-zinc-600 hover:bg-zinc-100"}`}>{l}</Link>
          ))}
        </nav>
        <form className="flex gap-2">
          {sent && <input type="hidden" name="tab" value="sudah" />}
          <select name="toko" defaultValue={toko} aria-label="Toko" className="inp w-48">
            <option value="">Semua toko</option>
            {STORE_LIST.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
          <button className="btn-2">Terapkan</button>
        </form>
      </div>
      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-zinc-50 text-left text-zinc-600">
            <tr><th className="p-3">Order</th><th className="p-3">Tanggal</th><th className="p-3">Pembeli</th><th className="p-3">Total</th><th className="p-3">Bayar</th><th className="p-3">Akun</th><th className="p-3">{sent ? "Dihubungi" : "Aksi"}</th></tr>
          </thead>
          <tbody>
            {rows.map((o) => (
              <tr key={o.id} className="border-t border-zinc-100 align-top">
                <td className="p-3 whitespace-nowrap"><Link href={`/admin/order/${o.id}`} className="font-medium hover:text-brand">{o.order_code}</Link><div className="text-xs text-zinc-500">{storeById(o.store_id).label}</div></td>
                <td className="p-3 whitespace-nowrap">{wibLabel(o.created_at)}</td>
                <td className="p-3">{o.customer_name}<div className="text-xs text-zinc-500">{o.customer_phone}</div></td>
                <td className="p-3 whitespace-nowrap">{rupiah(o.total)}</td>
                <td className="p-3"><StatusPill status={o.payment_status} /></td>
                <td className="p-3 text-xs text-zinc-600">{o.has_password ? (o.last_login_at ? `Aktif, masuk ${wibLabel(o.last_login_at)}` : "Sudah buat password") : o.has_account ? "Belum buat password" : "Belum ada akun"}</td>
                <td className="p-3">
                  {sent && o.access_sent_at && <div className="mb-1 text-xs text-zinc-500">{wibLabel(o.access_sent_at)}</div>}
                  <FollowupButton orderId={o.id} sent={sent} small />
                  <div className="mt-1"><MarkFollowup orderId={o.id} sent={sent} /></div>
                </td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={7} className="p-6 text-center text-zinc-500">{sent ? "Belum ada yang dihubungi." : "Semua pembeli sudah dihubungi."}</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
