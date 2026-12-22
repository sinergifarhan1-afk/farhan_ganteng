import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import { saveAdInfo } from "@/lib/checkout/ad-names";
import { savePixel } from "@/lib/meta/pixels";
import { purchasePixelKeys } from "@/lib/meta/purchase-target";

let db: Db;
const now = new Date("2026-12-22T03:00:00Z");
const pixels = [
  { key: "akun003", pixel_id: "1492803029209004", token: "T1", test_code: "" },
  { key: "hkm_12", pixel_id: "1465954081954670", token: "T2", test_code: "" },
];
beforeEach(async () => {
  ({ db } = await createTestDb());
  await savePixel(db, { key: "akun003", pixel_id: "1492803029209004", token: "T1", test_code: "", ad_account_id: "act_1237532218606158" });
  await savePixel(db, { key: "hkm_12", pixel_id: "1465954081954670", token: "T2", test_code: "", ad_account_id: "788657504210670" });
  await saveAdInfo(db, { "52747553514330": { name: "Iklan HKM", accountId: "788657504210670", accountName: "EVPO - Reglow HKM - 12" } });
});

describe("Purchase hanya ke Pixel akun iklan yang diklik terakhir", () => {
  it("ID iklan di UTM dikenali: hanya Pixel akun iklan itu", async () => {
    const keys = await purchasePixelKeys(db, pixels, { utm_content: "52747553514330", utm_campaign: "52747553318930" }, { now, fetchFn: vi.fn() });
    expect(keys).toEqual(["hkm_12"]);
  });

  it("parameter rg_px di link iklan menang dan tidak perlu cari ke Meta", async () => {
    const fetchFn = vi.fn();
    expect(await purchasePixelKeys(db, pixels, { rg_px: "AKUN003", utm_campaign: "999999999" }, { now, fetchFn })).toEqual(["akun003"]);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("organik, akun tak dikenal, atau akun tanpa Pixel: kosong (= semua Pixel)", async () => {
    expect(await purchasePixelKeys(db, pixels, {}, { now })).toEqual([]);
    expect(await purchasePixelKeys(db, pixels, { utm_campaign: "Promo Desember" }, { now })).toEqual([]);
    await saveAdInfo(db, { "111111": { name: "Akun lain", accountId: "555", accountName: "Akun X" } });
    expect(await purchasePixelKeys(db, pixels, { utm_content: "111111" }, { now })).toEqual([]);
  });

  it("ID akun iklan tersimpan tanpa awalan act_ dan tampil di admin", async () => {
    const { pixelsForAdmin } = await import("@/lib/meta/pixels");
    expect((await pixelsForAdmin(db)).map((p) => p.ad_account_id)).toEqual(["1237532218606158", "788657504210670"]);
  });
});
