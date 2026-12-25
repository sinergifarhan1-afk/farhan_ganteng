import { Inter, JetBrains_Mono } from "next/font/google";
import { currentStore } from "@/lib/store/site";
import "./admin.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const code = JetBrains_Mono({ subsets: ["latin"], variable: "--font-code", display: "swap" });

export const metadata = { title: `Admin ${currentStore().label}`, robots: { index: false } };

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return <div className={`adm ${inter.variable} ${code.variable}`}>{children}</div>;
}
