import { expect, test } from "vitest";
import { createTestDb } from "./harness";
import { getSetting, getSettings, putSetting } from "@/lib/settings";

test("setting menyimpan nilai terstruktur dan jatuh ke default", async () => {
  const { db } = await createTestDb();
  expect(await getSetting(db, "badge_all")).toBe("Mall");
  await putSetting(db, "vouchers", [{ code: "DISKON10", value: 10000 }]);
  expect(await getSetting(db, "vouchers")).toEqual([{ code: "DISKON10", value: 10000 }]);
  await putSetting(db, "vouchers", []);
  expect((await getSettings(db)).vouchers).toEqual([]);
});
