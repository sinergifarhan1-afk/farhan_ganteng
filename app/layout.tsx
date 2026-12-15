import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Reglow Indonesia",
  description: "Toko resmi Reglow Skincare",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
