import { expect, test } from "vitest";
import { normalizeSku } from "@/lib/catalog/sku";

test("kode baru tetap", () => {
  expect(normalizeSku("RG-RJ-20 RG-SPB-150 RG-SPC-90")).toBe("RG-RJ-20 RG-SPB-150 RG-SPC-90");
  expect(normalizeSku(" RG-PG-20 ")).toBe("RG-PG-20");
});
test("kode lama diganti kode baru, angka 1 dibuang", () => {
  expect(normalizeSku("RGFW 1 RGTN 1 RGDC 1 RGNC 1 RGSR 1 RGSM 1 RGPCH 1")).toBe("RG-SPC-90 RG-SPB-150 RG-RJ-20 RG-IW-20 RG-PG-20 RG-UGSM RG-PCH");
  expect(normalizeSku("RGMO 1 RGSM 1")).toBe("RG-CB-30 RG-UGSM");
  expect(normalizeSku("RGSR 1 RGSM 1 RGSS 1")).toBe("RG-PG-20 RG-UGSM RG-SL-30");
  expect(normalizeSku("RGPS 1")).toBe("RG-TE-20");
});
test("DarkSpot dan PCH yang menempel diurai", () => {
  expect(normalizeSku("DarkSpot + RG-LBS-4")).toBe("RG-RJ-20 RG-SPB-150 RG-SPC-90 RG-PG-20 RG-IW-20 RG-PCH RG-LBS-4");
  expect(normalizeSku("RG-GG-50 RG-SPC-90 RG-PG-20PCH")).toBe("RG-GG-50 RG-SPC-90 RG-PG-20 RG-PCH");
  expect(normalizeSku("RG-CB-30 RG-AH-100 - RG-PCH")).toBe("RG-CB-30 RG-AH-100 RG-PCH");
  expect(normalizeSku("RG-TUS-30 + RG-PDRN")).toBe("RG-TUS-30 RG-PDRN");
});
test("isi 2 pcs tetap berakhiran ' 2'", () => {
  expect(normalizeSku("RG-PG-20 2")).toBe("RG-PG-20 2");
});
test("kosong jadi null; kode di luar daftar dibiarkan", () => {
  expect(normalizeSku("")).toBeNull();
  expect(normalizeSku(null)).toBeNull();
  expect(normalizeSku("RG-CB-30 BUT-ND-4")).toBe("RG-CB-30 BUT-ND-4");
});
