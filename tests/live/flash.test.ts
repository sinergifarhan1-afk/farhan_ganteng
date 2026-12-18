import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import { putSetting } from "@/lib/settings";
import { pinnedFlash } from "@/lib/live/youtube";
import { liveFlashInfo, setLiveFlash } from "@/lib/admin/live";
import { feed } from "@/lib/live/chat";

let db: Db, id: number;
const NOW = new Date("2026-12-18T03:00:00Z");
beforeEach(async () => {
  ({ db } = await createTestDb());
  const [p] = await db.query<{ id: number }>("insert into products (slug, name, price, status, live) values ('serum','Serum',100000,'publish',true) returning id");
  id = Number(p.id);
});

describe("Flash sale Live (produk yang di-pin)", () => {
  it("menolak bila belum ada produk di-pin", async () => {
    await expect(setLiveFlash(db, { price: 80000, minutes: 30 }, NOW)).rejects.toThrow("Pin produk dulu");
  });

  it("mengatur harga & waktu berakhir pada produk yang di-pin, lalu tampil di feed", async () => {
    await putSetting(db, "live_pinned", id);
    await setLiveFlash(db, { price: 80000, minutes: 30 }, NOW);
    const end = new Date(NOW.getTime() + 30 * 60000);
    expect(await liveFlashInfo(db, NOW)).toMatchObject({ id, name: "Serum", price: 100000, flash_price: 80000, flash_end: end.toISOString() });
    expect(await pinnedFlash(db, NOW)).toEqual({ slug: "serum", price: 80000, end: end.getTime() });
    const f = await feed({ db, now: () => NOW, settings: {}, session: async () => "", pinned: async () => "serum", flash: () => pinnedFlash(db, NOW) });
    expect(f.flash).toEqual({ slug: "serum", price: 80000, end: end.getTime() });
  });

  it("harga harus di bawah harga normal, durasi 1 menit s.d. 7 hari", async () => {
    await putSetting(db, "live_pinned", id);
    await expect(setLiveFlash(db, { price: 100000, minutes: 30 }, NOW)).rejects.toThrow("lebih murah");
    await expect(setLiveFlash(db, { price: 50000, minutes: 0 }, NOW)).rejects.toThrow();
    await expect(setLiveFlash(db, { price: 50000, minutes: 7 * 1440 + 1 }, NOW)).rejects.toThrow();
  });

  it("berakhir atau dihentikan: tidak tampil lagi", async () => {
    await putSetting(db, "live_pinned", id);
    await setLiveFlash(db, { price: 80000, minutes: 1 }, NOW);
    expect(await pinnedFlash(db, new Date(NOW.getTime() + 61000))).toBeNull();
    await setLiveFlash(db, { price: 0, minutes: 0 }, NOW);
    expect(await pinnedFlash(db, NOW)).toBeNull();
    expect((await liveFlashInfo(db, NOW))?.flash_price).toBe(0);
  });
});
