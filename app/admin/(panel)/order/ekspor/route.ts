import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin/session";
import { db } from "@/lib/db/server";
import { queryOrders } from "@/lib/checkout/orders";
import { ordersCsv } from "@/lib/admin/order-csv";
import { STORES } from "@/lib/store/site";

const STATUS = new Set(["", "paid", "cod", "pending", "failed"]);
const MAX = 5000;

/** Unduh order sesuai filter halaman Order (status, toko, pencarian) sebagai CSV. */
export async function GET(req: Request) {
  await connection();
  await requireAdmin("orders");
  const sp = new URL(req.url).searchParams;
  const status = STATUS.has(sp.get("status") ?? "") ? (sp.get("status") ?? "") : "";
  const toko = sp.get("toko") && STORES[sp.get("toko")!] ? sp.get("toko")! : "";
  const { rows } = await queryOrders(db(), { status, store: toko, search: sp.get("q")?.trim() || undefined, perPage: MAX });
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
  return new Response("\uFEFF" + ordersCsv(rows), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="order-${toko || "semua"}-${day}.csv"`,
      "cache-control": "no-store",
    },
  });
}
