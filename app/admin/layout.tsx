import { Inter, JetBrains_Mono } from "next/font/google";
import { currentStore } from "@/lib/store/site";
import "./styles.css";

// preload: false supaya toko dengan desain lama tidak ikut mengunduh font ini.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap", preload: false });
const code = JetBrains_Mono({ subsets: ["latin"], variable: "--font-code", display: "swap", preload: false });

const site = currentStore();
export const metadata = { title: site.newAdmin ? `Admin ${site.label}` : "Reglow Admin", robots: { index: false } };

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return <div className={site.newAdmin ? `adm ${inter.variable} ${code.variable}` : "min-h-screen"}>{children}</div>;
}
