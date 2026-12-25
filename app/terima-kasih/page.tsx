import type { Metadata } from "next";
import { currentStore } from "@/lib/store/site";
import Script from "next/script";
import { connection } from "next/server";
import { Suspense } from "react";
import { db } from "@/lib/db/server";
import { getCheckoutSettings } from "@/lib/checkout/config";
import { loadCheckoutSecrets } from "@/lib/checkout/secrets";
import { THANKYOU_HTML } from "@/lib/checkout/markup";
import { safeJson, thankyouConfig } from "@/lib/checkout/page-config";
import { safePublicPixels } from "@/lib/meta/pixels";
import { TrackScript } from "@/components/track-script";
import { safeTiktokPixels } from "@/lib/track/tiktok-pixels";
import { cachedStore } from "@/lib/store/cached";
import { recommendProducts } from "@/lib/store/recos";

export const metadata: Metadata = { title: `Status Pesanan | ${currentStore().title}`, robots: { index: false, follow: false } };

async function Thankyou() {
  await connection();
  const conn = db();
  const cfg = thankyouConfig({ settings: await getCheckoutSettings(conn), secrets: await loadCheckoutSecrets(conn) });
  // "Kamu Mungkin Juga Suka" di halaman Pembayaran Tertunda: dari payload toko yang sudah di-cache.
  let recos: ReturnType<typeof recommendProducts> = [];
  try { recos = recommendProducts(JSON.parse((await cachedStore()).json), 10, currentStore().accurateCards); } catch { /* tanpa rekomendasi */ }
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: `window.RGCT_CONFIG=${safeJson({ ...cfg, recos })};` }} />
      <div dangerouslySetInnerHTML={{ __html: THANKYOU_HTML }} />
      <TrackScript meta={(await safePublicPixels(conn, currentStore())).map((p) => p.id)} tiktok={(await safeTiktokPixels(conn, currentStore())).map((p) => p.pixel_code)} />
      <Script src="/checkout/rgct.js" strategy="afterInteractive" />
    </>
  );
}

export default function ThankyouPage() {
  return (
    <>
      <link rel="stylesheet" href="/checkout/rgcs.css" precedence="default" />
      <link rel="stylesheet" href="/checkout/rgct.css" precedence="default" />
      <Suspense fallback={<div className="rgcs"><div className="rgcs-main"><div className="rgcs-card">Memuat pesanan…</div></div></div>}>
        <Thankyou />
      </Suspense>
    </>
  );
}
