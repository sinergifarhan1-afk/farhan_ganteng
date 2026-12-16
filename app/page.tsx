import type { Metadata } from "next";
import Script from "next/script";
import { connection } from "next/server";
import { Suspense } from "react";
import { cachedStore } from "@/lib/store/cached";
import { db } from "@/lib/db/server";
import { publicPixels } from "@/lib/meta/pixels";
import { MetaPixel } from "@/components/meta-pixel";

export const metadata: Metadata = {
  title: "Reglow Indonesia Official Store",
  description: "Toko resmi Reglow Skincare: 100% original, terdaftar BPOM.",
};

/** Data toko diambil saat request (bukan saat build), lalu di-cache lewat cachedStore. */
async function Store() {
  await connection();
  const { json, accent } = await cachedStore();
  const pixels = (await publicPixels(db())).map((p) => p.id);
  return (
    <>
      <div className="rgt-app" id="rgt-app" style={{ ["--rgt-accent" as string]: accent }}>
        <div className="rgt-loading">Memuat toko…</div>
      </div>
      <script type="application/json" id="rgt-data" dangerouslySetInnerHTML={{ __html: json }} />
      <MetaPixel ids={pixels} />
      <Script src="/store/toko.js" strategy="afterInteractive" />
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
