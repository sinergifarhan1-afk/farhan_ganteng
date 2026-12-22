import { describe, expect, it } from "vitest";
import { ordersCsv } from "@/lib/admin/order-csv";

describe("ekspor order CSV", () => {
  it("kolom tetap, kutip aman, nomor tidak jadi angka di Excel", () => {
    const csv = ordersCsv([{
      order_code: "RGI-1", created_at: "2026-12-22T03:00:00Z", store_id: "reglow", customer_name: 'Sari "Ayu"', customer_phone: "081234567890",
      address: "Jl. A, No. 1", district_label: "Tebet", items: [{ id: "a", name: "Serum", price: 1, qty: 2, weight: 1 }], total: 150000,
      payment_status: "cod", payment_type: "cod", courier_label: "JNT EZ", resi: "", shipping_status: "",
    }]);
    const [head, row] = csv.trim().split("\r\n");
    expect(head).toBe("Kode,Tanggal (WIB),Toko,Nama,WhatsApp,Alamat,Kecamatan,Produk,Total,Status bayar,Metode,Kurir,Resi,Status kirim");
    expect(row).toBe('RGI-1,22/12/2026 10.00,reglow,"Sari ""Ayu""",="081234567890","Jl. A, No. 1",Tebet,Serum x2,150000,COD,cod,JNT EZ,,');
  });

  it("isi yang diawali = + - @ dinetralkan (injeksi rumus)", () => {
    const csv = ordersCsv([{ order_code: "RGI-2", created_at: "2026-12-22T03:00:00Z", store_id: "reglow", customer_name: "=HYPERLINK(1)", customer_phone: "",
      address: "", district_label: "", items: [], total: 0, payment_status: "paid", payment_type: "", courier_label: "", resi: "", shipping_status: "" }]);
    expect(csv).toContain(",'=HYPERLINK(1),");
  });
});
