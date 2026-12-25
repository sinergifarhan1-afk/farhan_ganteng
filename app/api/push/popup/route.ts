import { connection } from "next/server";
import { db } from "@/lib/db/server";
import { cachedPopups } from "@/lib/push/cached";
import { popupEvent } from "@/lib/push/http";
import { publicPopups } from "@/lib/push/popup";
import { currentStore } from "@/lib/store/site";

/** Aturan pop-up yang sedang berlaku. Tidak disimpan CDN supaya mati/aktif langsung berlaku; datanya sudah di-cache di cachedPopups. */
export async function GET() {
  await connection();
  if (!currentStore().popups) return new Response(null, { status: 404 });
  try {
    const { popups, key } = await cachedPopups();
    const list = publicPopups(popups, Date.now());
    return Response.json({ popups: list, key: list.some((p) => p.ask_push) ? key : "" }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    // Toko tetap jalan tanpa pop-up. Bukan daftar kosong: popup.js mengartikannya "semua dimatikan" dan berhenti mencoba.
    console.error("popup gagal dibaca:", e);
    return Response.json({ success: false }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}

/** Hitungan tampil, klik, dan tutup dari popup.js. */
export async function POST(req: Request) {
  await connection();
  if (!currentStore().popups) return new Response(null, { status: 404 });
  return popupEvent(req, { db: db(), site: currentStore().id });
}
