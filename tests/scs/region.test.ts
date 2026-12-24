import { describe, expect, it } from "vitest";
import { fullCity, parseRegion } from "@/lib/scs/region";

describe("parseRegion", () => {
  it("memecah label RajaOngkir dan melengkapi Kota/Kabupaten lewat kecamatan", () => {
    expect(parseRegion("Kemang, Kemang, Bogor, Jawa Barat, 16310")).toEqual({ kelurahan: "Kemang", kecamatan: "Kemang", city: "Kabupaten Bogor", province: "Jawa Barat", postal_code: "16310" });
    expect(parseRegion("Batu Tulis, Bogor Selatan - Kota, Bogor, Jawa Barat, 16133")).toMatchObject({ kecamatan: "Bogor Selatan", city: "Kota Bogor" });
    expect(parseRegion("Jatiasih, Jatiasih, Bekasi, Jawa Barat, 17423")?.city).toBe("Kota Bekasi");
    expect(parseRegion("Mangliawan, Pakis, Malang, Jawa Timur, 65154")?.city).toBe("Kabupaten Malang");
    expect(parseRegion("Simomulyo, Sukomanunggal, Surabaya, Jawa Timur, 60281")?.city).toBe("Kota Surabaya");
    expect(parseRegion("Mirat, Leuwimunding, Majalengka, Jawa Barat, 45473")?.city).toBe("Kabupaten Majalengka");
    expect(parseRegion("X, Tebet, Jakarta Selatan, Dki Jakarta, 12810")).toMatchObject({ city: "Kota Jakarta Selatan", province: "DKI Jakarta" });
  });
  it("nama provinsi lama / dengan singkatan", () => {
    expect(parseRegion("Blang Oi, Meuraxa, Banda Aceh, Nanggroe Aceh Darussalam (nad), 23233")).toMatchObject({ city: "Kota Banda Aceh", province: "Aceh" });
    expect(parseRegion("Asam, Rangkui, Pangkal Pinang, Bangka Belitung, 33135")).toMatchObject({ city: "Kota Pangkal Pinang", province: "Kepulauan Bangka Belitung" });
    expect(parseRegion("X, Raba, Bima, Nusa Tenggara Barat (ntb), 84111")).toMatchObject({ city: "Kota Bima", province: "Nusa Tenggara Barat" });
  });
  it("kode pos kosong/bukan 5 angka tidak dikirim; label tidak lengkap = null", () => {
    expect(parseRegion("Kemang, Kemang, Bogor, Jawa Barat, 0")?.postal_code).toBe("");
    expect(parseRegion("Kemang, Bogor, Jawa Barat")).toMatchObject({ kelurahan: "", kecamatan: "Kemang", postal_code: "" });
    expect(parseRegion("Tebet, Jakarta Selatan")).toBeNull();
    expect(parseRegion("")).toBeNull();
  });
  it("fullCity: ejaan lain, awalan yang sudah ada, dan nama tak dikenal", () => {
    expect(fullCity("Padang Sidempuan", "X")).toBe("Kota Padangsidimpuan");
    expect(fullCity("Kepulauan Siau Tagulandang Biaro (sitaro)", "X")).toBe("Kabupaten Kepulauan Siau Tagulandang Biaro");
    expect(fullCity("Kab. Bogor", "X")).toBe("Kabupaten Bogor");
    expect(fullCity("Kota Depok", "X")).toBe("Kota Depok");
    expect(fullCity("Kotabaru", "X")).toBe("Kabupaten Kotabaru");
    for (const c of ["Muko Muko", "Batang Hari", "Tulang Bawang", "Labuhanbatu", "Gunung Kidul", "Karawang", "Paser"]) expect(fullCity(c, "X")).toBe(`Kabupaten ${c}`);
    for (const c of ["Sungaipenuh", "Palangka Raya", "Pematang Siantar", "Lubuk Linggau", "Tanjung Pinang", "Tangerang Selatan"]) expect(fullCity(c, "X")).toBe(`Kota ${c}`);
    expect(fullCity("Antah Berantah", "X")).toBe("Antah Berantah");
  });
});
