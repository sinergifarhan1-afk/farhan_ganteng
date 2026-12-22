import { beforeEach, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import { deletePixel, listPixels, pixelsForAdmin, publicPixels, savePixel } from "@/lib/meta/pixels";

let db: Db;
let pg: PGlite;
beforeEach(async () => { ({ db, pg } = await createTestDb()); });

describe("Pixel Meta", () => {
  it("normalisasi seperti plugin; token kosong = tidak diubah", async () => {
    await savePixel(db, { key: "BCA Utama", pixel_id: "1304-3649 97462204", token: " EAAtoken1234 ", test_code: "" });
    expect(await listPixels(db)).toEqual([{ key: "bca_utama", pixel_id: "1304364997462204", token: "EAAtoken1234", test_code: "" }]);
    await savePixel(db, { key: "bca_utama", pixel_id: "1304364997462204", token: "", test_code: "TEST71455" });
    expect((await listPixels(db))[0]).toMatchObject({ token: "EAAtoken1234", test_code: "TEST71455" });
  });

  it("menolak kunci/ID kosong", async () => {
    await expect(savePixel(db, { key: "", pixel_id: "123", token: "", test_code: "" })).rejects.toThrow();
    await expect(savePixel(db, { key: "a", pixel_id: "abc", token: "", test_code: "" })).rejects.toThrow();
  });

  it("tampilan publik & admin tanpa token", async () => {
    await savePixel(db, { key: "bca", pixel_id: "11111", token: "EAAsecret9876", test_code: "" });
    await savePixel(db, { key: "dua", pixel_id: "22222", token: "", test_code: "" });
    expect(await publicPixels(db)).toEqual([{ key: "bca", id: "11111" }, { key: "dua", id: "22222" }]);
    const admin = await pixelsForAdmin(db);
    expect(admin).toEqual([{ key: "bca", pixel_id: "11111", test_code: "", token_hint: "9876", ad_account_id: "" }, { key: "dua", pixel_id: "22222", test_code: "", token_hint: "", ad_account_id: "" }]);
    expect(JSON.stringify(admin)).not.toContain("EAAsecret");
    await deletePixel(db, "dua");
    expect((await listPixels(db)).map((p) => p.key)).toEqual(["bca"]);
  });

  it("anon tidak bisa membaca", async () => {
    await pg.exec("set role anon");
    try { await expect(pg.query("select * from meta_pixels")).rejects.toThrow(/permission denied/); } finally { await pg.exec("reset role"); }
  });
});

describe("Pixel tidak boleh menghalangi penjualan", () => {
  it("tabel bermasalah = daftar kosong, bukan error", async () => {
    const { safePixels, safePublicPixels } = await import("@/lib/meta/pixels");
    await savePixel(db, { key: "bca", pixel_id: "12345", token: "T", test_code: "" });
    expect((await safePixels(db)).length).toBe(1);
    await pg.exec("drop table meta_pixels");
    expect(await safePixels(db)).toEqual([]);
    expect(await safePublicPixels(db)).toEqual([]);
  });
});
