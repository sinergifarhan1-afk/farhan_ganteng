import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin/session";
import { db } from "@/lib/db/server";
import { getSetting, getSettings } from "@/lib/settings";
import { listLiveProducts, liveFlashInfo } from "@/lib/admin/live";
import { media } from "@/lib/admin/media";
import { currentLiveStatus, youtubeKey } from "@/lib/live/deps";
import { LiveSession } from "@/components/admin-new/live-session";
import { currentStore } from "@/lib/store/site";

export default async function LiveSessionPage() {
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
  const pinned = products.find((p) => p.id === pin);
  return (
    <>
      <div><h1 className="h1">Sesi Live</h1><p className="sub">Centang produk untuk keranjang Live, isi urutannya, lalu simpan. Saat siaran, tekan Tampilkan pada produk yang sedang dibahas; penonton melihatnya dalam sekitar 20 detik.</p></div>
      <section className="card grid gap-4 text-sm sm:grid-cols-2" aria-label="Status siaran">
        <div className="min-w-0">
          <div className="mb-1 text-xs font-semibold text-zinc-500">Status siaran</div>
          {!yt ? "Sumber Live memakai video .mp4. Ubah di Pengaturan Toko, bagian Live & Membership."
            : !hasKey ? <span className="text-amber-700">YouTube API Key belum diisi. Isi di Pengaturan Toko, bagian Live &amp; Membership.</span>
            : st?.live ? <span className="flex flex-wrap items-center gap-2"><span className="badge b-ok">Sedang live</span><span className="font-semibold">{st.title}</span></span>
            : "Tidak sedang live."}
          {st?.error && <span className="mt-1 block text-red-700">Pesan YouTube: {st.error}</span>}
        </div>
        <div className="min-w-0">
          <div className="mb-1 text-xs font-semibold text-zinc-500">Produk di layar</div>
          {pinned ? <span className="font-semibold">{pinned.name}</span> : "Tidak ada produk yang ditampilkan."}
        </div>
      </section>
      <LiveSession products={products} pin={pin} chatOn={String(s.live_chat) === "web"} flash={flash} />
    </>
  );
}
