import { connection } from "next/server";
import Link from "next/link";
import { db } from "@/lib/db/server";
import { listReviews } from "@/lib/admin/reviews";
import { ReviewImport } from "@/components/admin/review-import";
import NewPage from "@/components/admin-new/pages/ulasan";
import { currentStore } from "@/lib/store/site";

export default async function ReviewsPage() {
  if (currentStore().newAdmin) return <NewPage />;
  await connection(); // data admin selalu dibaca saat request
  const { rows, total } = await listReviews(db());
  return (
    <div>
      <div className="mb-5 flex items-center justify-between"><h1 className="text-2xl font-bold">Ulasan <span className="text-base font-normal text-zinc-500">({total.toLocaleString("id-ID")})</span></h1><Link href="/admin/ulasan/baru" className="btn">Tambah ulasan</Link></div>
      <ReviewImport />
      {total > rows.length && <p className="mb-2 text-sm text-zinc-500">Menampilkan {rows.length} ulasan terbaru.</p>}
      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-zinc-50 text-left text-zinc-600"><tr><th className="p-3">Pembeli</th><th className="p-3">Produk</th><th className="p-3">Rating</th><th className="p-3">Ulasan</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-zinc-100">
                <td className="p-3"><Link className="font-medium hover:text-brand" href={`/admin/ulasan/${r.id}`}>{r.name}</Link></td>
                <td className="max-w-xs truncate p-3">{r.product}{r.source && <span className="ml-1 text-xs text-zinc-500">· {r.source}</span>}</td><td className="p-3">{"★".repeat(r.rating)}</td><td className="max-w-md truncate p-3 text-zinc-600">{r.text}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={4} className="p-6 text-center text-zinc-500">Belum ada ulasan.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
