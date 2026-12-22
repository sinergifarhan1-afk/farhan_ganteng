import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import { accountOf, resolveAdInfo, saveAdInfo } from "@/lib/checkout/ad-names";

let db: Db;
beforeEach(async () => {
  ({ db } = await createTestDb());
});

const graph = vi.fn(async (url: string) => {
  const ids = (new URL(url).searchParams.get("ids") ?? "").split(",");
  const data: Record<string, Record<string, string>> = {
    "111111": { id: "111111", name: "CBO Peeling", account_id: "788657504210670" },
    act_788657504210670: { id: "act_788657504210670", name: "EVPO - Reglow HKM - 12" },
  };
  return new Response(JSON.stringify(Object.fromEntries(ids.filter((i) => data[i]).map((i) => [i, data[i]]))), { status: 200 });
});

describe("akun iklan", () => {
  it("mengambil akun iklan dari Meta lalu menyimpannya", async () => {
    const info = await resolveAdInfo(db, ["111111"], { tokens: ["ok"], fetchFn: graph, now: new Date() });
    expect(info.get("111111")).toEqual({ name: "CBO Peeling", accountId: "788657504210670", accountName: "EVPO - Reglow HKM - 12" });
    const again = await resolveAdInfo(db, ["111111"], { tokens: ["ok"], fetchFn: vi.fn(), now: new Date() });
    expect(again.get("111111")?.accountName).toBe("EVPO - Reglow HKM - 12");
  });

  it("akun order diambil dari ID ad, ad set, campaign atau utm_id yang dikenal", async () => {
    await saveAdInfo(db, { "222222": { name: "Kampanye", accountId: "999", accountName: "Akun 9" } });
    const info = await resolveAdInfo(db, ["222222"], { tokens: [], now: new Date() });
    expect(accountOf(info, { utm_campaign: "Nama Kampanye", utm_id: "222222" })).toEqual({ id: "999", name: "Akun 9" });
    expect(accountOf(info, { utm_campaign: "333333" })).toBeNull();
    expect(accountOf(info, null)).toBeNull();
  });
});
