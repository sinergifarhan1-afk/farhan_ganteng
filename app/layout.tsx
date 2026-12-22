import type { Metadata, Viewport } from "next";
import { currentStore, THEME_ACCENT } from "@/lib/store/site";

const site = currentStore();
const appleseed = site.theme === "appleseed";
const space = site.theme === "space";
export const metadata: Metadata = { title: site.title, description: site.description, icons: { icon: "/api/favicon", apple: "/api/favicon" } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: THEME_ACCENT[site.theme] };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" data-theme={site.theme}>
      <body style={{ margin: 0, background: appleseed ? "#D9D3FA" : space ? "#E1F0E0" : "#f5f5f5" }}>
        {appleseed && (
          <>
            <link rel="preconnect" href="https://fonts.googleapis.com" />
            <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap" precedence="default" />
            {/* Semua aturan tema diawali html[data-theme="appleseed"], jadi menang atas toko.css dan rgcs.css apa pun urutan muatnya. */}
            <link rel="stylesheet" href="/store/tema-appleseed.css" precedence="default" />
          </>
        )}
        {space && (
          <>
            <link rel="preconnect" href="https://fonts.googleapis.com" />
            <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Public+Sans:wght@300;400;500;600;700&display=swap" precedence="default" />
            <link rel="stylesheet" href="/store/tema-space.css" precedence="default" />
          </>
        )}
        {children}
      </body>
    </html>
  );
}
