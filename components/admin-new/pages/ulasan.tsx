import { connection } from "next/server";
import Link from "next/link";
import { db } from "@/lib/db/server";
import { listReviews } from "@/lib/admin/reviews";
import { ReviewImport } from "@/components/admin-new/review-import";

export default async function ReviewsPage() {
  await connection(); // data admin selalu dibaca saat request
  const { rows, total } = await listReviews(db());
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h1 className="h1">Ulasan</h1><p className="sub">{total.toLocaleString("id-ID")} ulasan tersimpan{total > rows.length ? `, menampilkan ${rows.length} yang terbaru` : ""}.</p></div>
        <Link href="/admin/ulasan/baru" className="btn">Tambah ulasan</Link>
      </div>
      <ReviewImport />
      <div className="tblbox">
        <table className="tbl stack">
          <thead><tr><th>Pembeli</th><th>Rating</th><th>Ulasan</th><th>Produk</th><th><span className="sr-only">Aksi</span></th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td data-l="Pembeli" className="font-semibold">{r.name}</td>
                <td data-l="Rating" className={`font-semibold whitespace-nowrap tabular-nums ${r.rating < 4 ? "text-red-700" : ""}`}>{r.rating} dari 5</td>
                <td><p className="line-clamp-2 max-w-lg">{r.text || <span className="text-zinc-500">Tanpa teks</span>}</p></td>
                <td data-l="Produk"><div className="min-w-0"><div className="max-w-56 truncate" title={r.product}>{r.product}</div>{r.source && <div className="text-xs text-zinc-500">{r.source}</div>}</div></td>
                <td className="text-right"><Link href={`/admin/ulasan/${r.id}`} className="btn-2 btn-sm" aria-label={`Ubah ulasan ${r.name}`}>Ubah</Link></td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={5} className="empty">Belum ada ulasan. Impor dari TikTok Shop atau tambah satu per satu.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
