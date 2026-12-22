/** Ekspor order ke CSV (dibuka Excel / Google Sheets). Murni, tanpa DB. */
import type { OrderItem } from "@/lib/checkout/orders";

export interface CsvOrder {
  order_code: string; created_at: string | Date; store_id?: string | null; customer_name: string; customer_phone: string;
  address: string; district_label: string; items: OrderItem[]; total: number; payment_status: string; payment_type: string | null;
  courier_label: string; resi: string | null; shipping_status: string | null;
}

const PAY: Record<string, string> = { paid: "Lunas", cod: "COD", pending: "Menunggu", failed: "Gagal", refunded: "Dikembalikan" };
const HEAD = ["Kode", "Tanggal (WIB)", "Toko", "Nama", "WhatsApp", "Alamat", "Kecamatan", "Produk", "Total", "Status bayar", "Metode", "Kurir", "Resi", "Status kirim"];

function cell(v: unknown): string {
  let s = v === null || v === undefined ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // cegah rumus dijalankan spreadsheet
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
const wib = (d: string | Date) => new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false })
  .format(new Date(d)).replace(",", "");

export function ordersCsv(rows: CsvOrder[]): string {
  const lines = [HEAD.join(",")];
  for (const o of rows) {
    lines.push([
      cell(o.order_code), cell(wib(o.created_at)), cell(o.store_id ?? ""), cell(o.customer_name),
      o.customer_phone ? `="${o.customer_phone.replace(/"/g, "")}"` : "", // tetap teks: 0 di depan tidak hilang
      cell(o.address), cell(o.district_label), cell(o.items.map((i) => `${i.name} x${i.qty}`).join("; ")), cell(o.total),
      cell(PAY[o.payment_status] ?? o.payment_status), cell(o.payment_type ?? ""), cell(o.courier_label), cell(o.resi ?? ""), cell(o.shipping_status ?? ""),
    ].join(","));
  }
  return lines.join("\r\n") + "\r\n";
}
