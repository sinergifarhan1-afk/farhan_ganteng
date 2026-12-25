import Script from "next/script";
import { currentStore } from "@/lib/store/site";
import { browserMap } from "@/lib/track/events";
import { internalOn } from "@/lib/track/internal";

/**
 * Pelacak toko: Pixel Meta + Pixel TikTok + log perilaku. Antrean `rgt(...)` dipasang lebih dulu,
 * jadi skrip toko/checkout boleh memanggil rgt('track', ...) sebelum rgtrack.js selesai dimuat.
 */
export function TrackScript({ meta, tiktok }: { meta: string[]; tiktok: string[] }) {
  const cfg = {
    meta: [...new Set(meta.map((i) => String(i).replace(/\D+/g, "")).filter(Boolean))],
    tiktok: [...new Set(tiktok.map((c) => String(c).replace(/[^A-Za-z0-9]/g, "")).filter(Boolean))],
    map: browserMap(internalOn(currentStore().id)),
    url: "/api/track",
  };
  const boot = `window.RG_TRACK=${JSON.stringify(cfg).replace(/</g, "\\u003c")};window.rgt=window.rgt||function(){(window.rgt.q=window.rgt.q||[]).push(arguments)};`;
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: boot }} />
      <Script src="/track/rgtrack.js" strategy="afterInteractive" />
    </>
  );
}
