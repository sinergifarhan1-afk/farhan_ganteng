import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin/session";
import { db } from "@/lib/db/server";
import { getSetting, getSettings } from "@/lib/settings";
import { listLiveProducts, liveFlashInfo } from "@/lib/admin/live";
import { media } from "@/lib/admin/media";
import { currentLiveStatus, youtubeKey } from "@/lib/live/deps";
import { LiveSession } from "@/components/admin/live-session";
import { currentStore } from "@/lib/store/site";
import NewPage from "@/components/admin-new/pages/sesi-live";

export default async function LiveSessionPage() {
  if (currentStore().newAdmin) return <NewPage />;
  await connection();
  await requireAdmin("live");
  const conn = db();
  const s = await getSettings(conn, currentStore());
  const products = (await listLiveProducts(conn)).map((p) => ({ ...p, image: p.image ? media(p.image) : "" }));
  const pin = Number(await getSetting(conn, "live_pinned")) || 0;
  const flash = await liveFlashInfo(conn);
  const yt = String(s.live_source) === "youtube";
  const st = yt ? await currentLiveStatus(conn) : null;
  const hasKey = yt ? !!(await youtubeKey(conn)) : false;
  return (
    <div>
      <h1 className="h1">Sesi Live</h1>
      <p className="mb-4 max-w-3xl text-sm text-zinc-600">
        Centang produk yang muncul di <strong>keranjang Live</strong>, isi nomor urutnya, lalu Simpan. Saat live, klik <strong>Tampilkan</strong> pada
        produk yang sedang dibahas host: produk itu muncul sebagai kartu di layar live (pengunjung melihatnya dalam ±20 detik).
      </p>
      <div className="card mb-4 text-sm">
        <strong>Status live:</strong>{" "}
        {!yt ? "Sumber Live = video .mp4 (atur di Pengaturan Toko → Live & Membership)."
          : !hasKey ? <span className="text-amber-700">YouTube API Key belum diisi (Pengaturan Toko → Live & Membership).</span>
          : st?.live ? <span className="text-green-700">Sedang LIVE: {st.title}</span>
          : "Tidak sedang live."}
        {st?.error && <span className="mt-1 block text-red-700">Pesan YouTube: {st.error}</span>}
      </div>
      <LiveSession products={products} pin={pin} chatOn={String(s.live_chat) === "web"} flash={flash} />
    </div>
  );
}
