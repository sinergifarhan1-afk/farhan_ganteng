import type { Metadata } from "next";
import Script from "next/script";
import { cachedStore } from "@/lib/store/cached";

export async function generateMetadata(): Promise<Metadata> {
  const { title } = await cachedStore();
  return { title, description: "Toko resmi Reglow Skincare: 100% original, terdaftar BPOM." };
}

export default async function StorePage() {
  const { json, accent } = await cachedStore();
  return (
    <>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&display=swap" precedence="default" />
      <link rel="stylesheet" href="/store/toko.css" precedence="default" />
      <div className="rgt-app" id="rgt-app" style={{ ["--rgt-accent" as string]: accent }}>
        <div className="rgt-loading">Memuat toko…</div>
      </div>
      <script type="application/json" id="rgt-data" dangerouslySetInnerHTML={{ __html: json }} />
      <Script src="/store/toko.js" strategy="afterInteractive" />
    </>
  );
}
