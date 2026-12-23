import { describe, expect, it } from "vitest";
import { codBlocked, PROVINCES, provinceOf } from "@/lib/checkout/region";

describe("COD per provinsi", () => {
  it("provinsi diambil dari label kecamatan (sebelum kode pos)", () => {
    expect(provinceOf("Tebet Barat, Tebet, Jakarta Selatan, Dki Jakarta, 12810")).toBe("DKI Jakarta");
    expect(provinceOf("Abepura, Jayapura, Papua, 99351")).toBe("Papua");
    expect(provinceOf("Sorong, Sorong, Papua Barat Daya")).toBe("Papua Barat Daya");
    expect(provinceOf("Kupang, Kota Kupang, Nusa Tenggara Timur (NTT), 85111")).toBe("Nusa Tenggara Timur");
    expect(provinceOf("Antah, Berantah")).toBe("");
    expect(provinceOf("")).toBe("");
  });
  it("38 provinsi, tanpa duplikat", () => {
    expect(PROVINCES).toHaveLength(38);
    expect(new Set(PROVINCES).size).toBe(38);
  });
  it("diblokir hanya bila provinsinya ada di daftar (tidak peka huruf besar/kecil)", () => {
    const blocked = ["Papua", "Kalimantan Timur"];
    expect(codBlocked("Abepura, Jayapura, Papua, 99351", blocked)).toBe(true);
    expect(codBlocked("Sorong, Sorong, PAPUA BARAT DAYA, 98411", blocked)).toBe(false); // Papua ≠ Papua Barat Daya
    expect(codBlocked("Samarinda Ulu, Samarinda, Kalimantan Timur, 75124", blocked)).toBe(true);
    expect(codBlocked("Tebet Barat, Tebet, Jakarta Selatan, Dki Jakarta, 12810", blocked)).toBe(false);
    expect(codBlocked("Abepura, Jayapura, Papua, 99351", [])).toBe(false);
  });
});
