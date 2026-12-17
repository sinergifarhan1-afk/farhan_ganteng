import { connection } from "next/server";
import { db } from "@/lib/db/server";
import { mediaUrl } from "@/lib/store/media";
import { reviewsResponse } from "@/lib/store/reviews-http";
import { currentStore } from "@/lib/store/site";

/** Ulasan produk per halaman untuk tombol "Lihat semua ulasan" di toko. */
export async function GET(req: Request) {
  await connection();
  return reviewsResponse(db(), new URL(req.url), mediaUrl, currentStore().brands);
}
