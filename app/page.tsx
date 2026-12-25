import type { Metadata } from "next";
import Script from "next/script";
import { connection } from "next/server";
import { Suspense } from "react";
import { cachedStore } from "@/lib/store/cached";
import { TrackScript } from "@/components/track-script";
import { currentStore } from "@/lib/store/site";

const site = currentStore();
export const metadata: Metadata = { title: `${site.title} Official Store`, description: site.description };

/** Data toko diambil saat request (bukan saat build), lalu di-cache lewat cachedStore. */
async function Store() {
  await connection();
  const { json, accent, pixels, tiktok } = await cachedStore();
  return (
    <>
      <div className="rgt-app" id="rgt-app" data-popups={site.popups ? "" : undefined} data-flexible-search={site.flexibleSearch ? "" : undefined} data-accurate-cards={site.accurateCards ? "" : undefined} style={{ ["--rgt-accent" as string]: accent }}>
        <div className="rgt-loading">Memuat toko…</div>
      </div>
      <script type="application/json" id="rgt-data" dangerouslySetInnerHTML={{ __html: json }} />
      <TrackScript meta={pixels} tiktok={tiktok} />
      <Script src="/store/toko.js" strategy="afterInteractive" />
      {site.popups && <Script src="/store/popup.js" strategy="lazyOnload" />}
    </>
  );
}

export default function StorePage() {
  return (
    <>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&display=swap" precedence="default" />
      <link rel="stylesheet" href="/store/toko.css" precedence="default" />
      <Suspense fallback={<div className="rgt-app"><div className="rgt-loading">Memuat toko…</div></div>}>
        <Store />
      </Suspense>
    </>
  );
}
