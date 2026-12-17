import type { Metadata, Viewport } from "next";
import { currentStore } from "@/lib/store/site";

const site = currentStore();
export const metadata: Metadata = { title: site.title, description: site.description, icons: { icon: "/api/favicon", apple: "/api/favicon" } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#ee4d2d" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body style={{ margin: 0, background: "#f5f5f5" }}>{children}</body>
    </html>
  );
}
