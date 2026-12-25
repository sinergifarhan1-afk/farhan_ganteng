import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin/session";
import { db } from "@/lib/db/server";
import { midtrans, MidtransError } from "@/lib/checkout/midtrans";
import { getOrder } from "@/lib/checkout/orders";
import { paymentProof, plain, ProofError } from "@/lib/checkout/payment-proof";
import { logoPng, proofImage } from "@/lib/checkout/payment-proof-image";
import { loadCheckoutSecrets } from "@/lib/checkout/secrets";
import { getSettings } from "@/lib/settings";
import { currentStore, DEFAULT_STORE_ID } from "@/lib/store/site";

const text = (message: string, status: number) =>
  new Response(message, { status, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });

/** Unduh bukti pembayaran satu order sebagai PNG. Status selalu dibaca langsung dari Midtrans saat tombol diklik. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  await connection();
  await requireAdmin("orders");
  const site = currentStore();
  if (!site.paymentProof) return text("Bukti bayar tidak tersedia di toko ini.", 404);
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) return text("Order tidak ditemukan.", 404);
  const conn = db();
  const order = await getOrder(conn, id);
  if (!order || String(order.store_id || DEFAULT_STORE_ID) !== site.id) return text("Order tidak ditemukan.", 404);
  if (order.payment_status === "cod") return text("Order COD tidak punya pembayaran Midtrans.", 409);
  const { serverKey, production } = (await loadCheckoutSecrets(conn)).midtrans;
  if (!serverKey) return text("Midtrans belum dikonfigurasi.", 503);
  try {
    const st = await midtrans({ serverKey, production, siteUrl: "" }).getStatus(order.order_code);
    const proof = paymentProof(order, st, { now: new Date(), production });
    const settings = await getSettings(conn, site);
    const store = { name: plain(settings.store_name, 40) || site.title, domain: site.label, logo: await logoPng(String(settings.store_logo ?? "")) };
    // Ditunggu sampai jadi: bila gambar gagal dibuat, admin mendapat pesan, bukan file PNG yang rusak.
    const png = await (await proofImage(proof, store)).arrayBuffer();
    return new Response(png, { headers: {
      "content-type": "image/png",
      "content-disposition": `attachment; filename="bukti-bayar-${order.order_code}.png"`,
      "cache-control": "no-store",
    } });
  } catch (e) {
    if (e instanceof ProofError || e instanceof MidtransError) return text(e.message, e.status);
    console.error("bukti bayar gagal dibuat:", e);
    return text("Gambar bukti bayar gagal dibuat. Coba lagi.", 500);
  }
}
