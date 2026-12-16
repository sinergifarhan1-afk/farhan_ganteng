import { beforeEach, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import { liveSalt } from "@/lib/live/store";
import { saveSettings } from "@/lib/admin/settings";
import { getSetting } from "@/lib/settings";
import { saveSecrets, secretStatus, storedSecrets } from "@/lib/checkout/secrets";

let db: Db;
let pg: PGlite;
beforeEach(async () => { ({ db, pg } = await createTestDb()); });

describe("skema & pengaturan live", () => {
  it("pengaturan live tersimpan dan divalidasi", async () => {
    await saveSettings(db, { live_source: "youtube", live_chat: "web", yt_channel: "https://www.youtube.com/@reglowofficialindonesia", chat_badwords: "kata1\nkata2" });
    expect(await getSetting(db, "live_source")).toBe("youtube");
    await expect(saveSettings(db, { live_source: "tiktok" as never })).rejects.toThrow();
    await expect(saveSettings(db, { live_chat: "x" as never })).rejects.toThrow();
  });

  it("kunci YouTube bisa diisi di admin, salt tidak ikut terlihat", async () => {
    await saveSecrets(db, { YOUTUBE_API_KEY: "AIzaTEST1234" });
    const salt = await liveSalt(db);
    expect(salt).toMatch(/^[0-9a-f]{64}$/);
    expect(await liveSalt(db)).toBe(salt);
    const stored = await storedSecrets(db);
    expect(stored).toEqual({ YOUTUBE_API_KEY: "AIzaTEST1234" });
    expect(secretStatus({}, stored).YOUTUBE_API_KEY).toEqual({ source: "admin", hint: "1234" });
  });

  it("anon tidak bisa membaca tabel live", async () => {
    await pg.exec("set role anon");
    try {
      for (const t of ["live_messages", "live_blocked", "live_viewers"]) await expect(pg.query(`select * from ${t}`)).rejects.toThrow(/permission denied/);
    } finally { await pg.exec("reset role"); }
  });
});
