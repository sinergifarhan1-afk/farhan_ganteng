import type { Metadata, Viewport } from "next";
import { currentStore, THEME_ACCENT } from "@/lib/store/site";

const site = currentStore();
const glowra = site.theme === "glowra";
export const metadata: Metadata = { title: site.title, description: site.description, icons: { icon: "/api/favicon", apple: "/api/favicon" } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: THEME_ACCENT[site.theme] };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" data-theme={site.theme}>
      <body style={{ margin: 0, background: glowra ? "#FFF7FA" : "#f5f5f5" }}>
        {glowra && (
          <>
            <link rel="preconnect" href="https://fonts.googleapis.com" />
            <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" precedence="default" />
            {/* Semua aturan tema diawali html[data-theme="glowra"], jadi menang atas toko.css dan rgcs.css apa pun urutan muatnya. */}
            <link rel="stylesheet" href="/store/tema-glowra.css" precedence="default" />
          </>
        )}
        {children}
      </body>
    </html>
  );
}
