import { connection } from "next/server";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin/session";
import { db } from "@/lib/db/server";
import { leadStats, queryLeads, waLink } from "@/lib/checkout/leads";
import { rupiah, wibLabel } from "@/lib/checkout/service";
import { LeadContactButton, LeadPill } from "@/components/admin/lead-actions";
import { AdCell } from "@/components/admin/ad-cell";
import { adInfoForOrders } from "@/lib/checkout/ad-names";

const TABS: [string, string][] = [["open", "Belum beli"], ["contacted", "Sudah dihubungi"], ["ordered", "Jadi beli"], ["all", "Semua"]];
const PER_PAGE = 30;

export default async function LeadsPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string }> }) {
  await connection();
  await requireAdmin("leads"); // data pribadi: cek admin di halaman juga, bukan hanya di layout
  const sp = await searchParams;
  const tab = TABS.some(([k]) => k === sp.status) ? (sp.status as string) : "open";
  const page = Math.max(1, Number(sp.page) || 1);
  const conn = db();
  let st: Awaited<ReturnType<typeof leadStats>>;
  let res: Awaited<ReturnType<typeof queryLeads>>;
  try {
    st = await leadStats(conn);
    res = await queryLeads(conn, { status: tab === "all" ? "" : tab, search: sp.q?.trim(), page, perPage: PER_PAGE });
  } catch (e) {
    // Tampilkan kode error database (tanpa detail koneksi) supaya penyebabnya bisa dilacak.
    const err = e as { code?: string; message?: string };
    return (
      <div>
        <h1 className="mb-3 text-2xl font-bold">Calon Pembeli</h1>
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
          Data calon pembeli belum bisa dibaca. Kode: {err.code ?? "unknown"}. {String(err.message ?? "").slice(0, 200)}
        </p>
      </div>
    );
  }
  const { total, rows } = res;
  const names = await adInfoForOrders(conn, rows.map((r) => r.utm)).catch(() => new Map());
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const href = (o: Record<string, string | number | undefined>) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries({ status: tab, q: sp.q, ...o })) if (v) q.set(k, String(v));
    return `/admin/calon-pembeli?${q.toString()}`;
  };
  const stats: [string, number][] = [["Belum beli", st.open], ["Sudah dihubungi", st.contacted], ["Jadi beli", st.ordered]];

  return (
    <div>
      <div className="mb-5">
        <h1 className="text-2xl font-bold">Calon Pembeli</h1>
        <p className="text-sm text-zinc-500">
          Pengunjung yang sudah mengisi formulir checkout (minimal nomor WhatsApp). Tersimpan otomatis walau belum klik
          &quot;Buat Pesanan&quot;, dan berubah jadi &quot;Jadi beli&quot; saat order dengan nomor yang sama masuk.
        </p>
      </div>
      <div className="mb-5 grid grid-cols-3 gap-3">
        {stats.map(([l, v]) => (
          <div key={l} className="rounded-xl border border-zinc-200 bg-white p-4">
            <div className="text-xs text-zinc-500">{l} (30 hari)</div><div className="mt-1 text-xl font-semibold">{v}</div>
          </div>
        ))}
      </div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <nav className="flex flex-wrap gap-1" aria-label="Filter status">
          {TABS.map(([k, l]) => (
            <Link key={k} href={href({ status: k, page: undefined })} aria-current={tab === k ? "page" : undefined}
              className={`rounded-md px-3 py-1.5 text-sm ${tab === k ? "bg-brand/10 font-medium text-brand" : "text-zinc-600 hover:bg-zinc-100"}`}>{l}</Link>
          ))}
        </nav>
        <form className="flex gap-2">
          <input type="hidden" name="status" value={tab} />
          <input name="q" defaultValue={sp.q} placeholder="Cari nama, HP, alamat" aria-label="Cari calon pembeli" className="inp w-64" />
          <button className="btn-2">Cari</button>
        </form>
      </div>
      <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-zinc-50 text-left text-zinc-600">
            <tr><th className="p-3">Terakhir diisi</th><th className="p-3">Nama / WhatsApp</th><th className="p-3">Alamat</th><th className="p-3">Produk</th><th className="p-3">Subtotal</th><th className="p-3">Sumber iklan</th><th className="p-3">Status</th><th className="p-3"></th></tr>
          </thead>
          <tbody>
            {rows.map((l) => (
              <tr key={l.id} className="border-t border-zinc-100 align-top hover:bg-zinc-50">
                <td className="p-3 whitespace-nowrap">{wibLabel(l.updated_at)}</td>
                <td className="p-3">
                  {l.customer_name || "-"}
                  <div className="text-xs">
                    <a className="text-brand hover:underline" target="_blank" rel="noopener noreferrer"
                      href={waLink(l.customer_phone, `Halo${l.customer_name ? ` Kak ${l.customer_name}` : ""}, kami dari Reglow. Pesananmu belum selesai, ada yang bisa kami bantu?`)}>
                      {l.customer_phone}
                    </a>
                  </div>
                  {l.customer_email && <div className="text-xs text-zinc-500">{l.customer_email}</div>}
                </td>
                <td className="max-w-xs p-3">{l.address || "-"}<div className="text-xs text-zinc-500">{l.district_label}</div>{l.note && <div className="text-xs text-zinc-500">Catatan: {l.note}</div>}</td>
                <td className="max-w-xs p-3">{l.items.length ? l.items.map((it) => `${it.name} x${it.qty}`).join(", ") : "-"}</td>
                <td className="p-3 whitespace-nowrap">{l.subtotal ? rupiah(l.subtotal) : "-"}</td>
                <td className="min-w-48 max-w-xs p-3 text-xs"><AdCell utm={l.utm} names={names} /></td>
                <td className="p-3">
                  <LeadPill status={l.status} />
                  {l.order_code && <div className="mt-1 text-xs text-zinc-500">{l.order_code}</div>}
                </td>
                <td className="p-3">{l.status !== "ordered" && <LeadContactButton id={l.id} contacted={l.status === "contacted"} />}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={8} className="p-6 text-center text-zinc-500">Belum ada calon pembeli.</td></tr>}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="mt-4 flex items-center gap-3 text-sm">
          {page > 1 && <Link className="btn-2" href={href({ page: page - 1 })}>← Sebelumnya</Link>}
          <span>Halaman {page} dari {pages} ({total} calon pembeli)</span>
          {page < pages && <Link className="btn-2" href={href({ page: page + 1 })}>Berikutnya →</Link>}
        </div>
      )}
    </div>
  );
}
