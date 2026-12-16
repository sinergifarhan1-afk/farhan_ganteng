import Script from "next/script";
import { pixelSnippet } from "@/lib/meta/snippet";

/** Meta Pixel untuk halaman toko & terima kasih (checkout memuat Pixel sendiri lewat rgcs.js). */
export function MetaPixel({ ids }: { ids: string[] }) {
  const code = pixelSnippet(ids);
  return code ? <Script id="meta-pixel" strategy="afterInteractive">{code}</Script> : null;
}
