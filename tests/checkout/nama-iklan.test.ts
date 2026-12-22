import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import { resolveAdNames, saveAdNames } from "@/lib/checkout/ad-names";

let db: Db;
beforeEach(async () => {
  ({ db } = await createTestDb());
});

const graph = (names: Record<string, string>, okTokens: string[]) =>
  vi.fn(async (url: string) => {
    const u = new URL(url);
    if (!okTokens.includes(u.searchParams.get("access_token") ?? "")) return new Response('{"error":{"message":"no access"}}', { status: 400 });
    const out: Record<string, { id: string; name: string }> = {};
    for (const id of (u.searchParams.get("ids") ?? "").split(",")) if (names[id]) out[id] = { id, name: names[id] };
    return new Response(JSON.stringify(out), { status: 200 });
  });

describe("resolveAdNames", () => {
  it("memakai nama yang sudah tersimpan tanpa memanggil Meta", async () => {
    await saveAdNames(db, { "111111": "CBO Peeling" });
    const fetchFn = vi.fn();
    const names = await resolveAdNames(db, ["111111"], { tokens: ["t"], fetchFn, now: new Date() });
    expect(names.get("111111")).toBe("CBO Peeling");
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("mencari ID baru ke Meta dengan token yang punya akses lalu menyimpannya", async () => {
    const fetchFn = graph({ "222222": "Adset Jawa", "333333": "Iklan Video 1" }, ["ok"]);
    const names = await resolveAdNames(db, ["222222", "333333"], { tokens: ["salah", "ok"], fetchFn, now: new Date() });
    expect(names.get("222222")).toBe("Adset Jawa");
    expect(names.get("333333")).toBe("Iklan Video 1");
    const again = await resolveAdNames(db, ["222222"], { tokens: ["ok"], fetchFn: vi.fn(), now: new Date() });
    expect(again.get("222222")).toBe("Adset Jawa");
  });

  it("nilai yang bukan ID (sudah nama) tidak dicari", async () => {
    const fetchFn = vi.fn();
    const names = await resolveAdNames(db, ["KGS Desember", ""], { tokens: ["t"], fetchFn, now: new Date() });
    expect(names.size).toBe(0);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("ID yang tidak ketemu tidak dicari lagi sampai 1 hari", async () => {
    const fetchFn = graph({}, ["ok"]);
    const t0 = new Date("2026-12-22T00:00:00Z");
    await resolveAdNames(db, ["444444"], { tokens: ["ok"], fetchFn, now: t0 });
    await resolveAdNames(db, ["444444"], { tokens: ["ok"], fetchFn, now: new Date(t0.getTime() + 3600_000) });
    expect(fetchFn).toHaveBeenCalledTimes(1);
    await resolveAdNames(db, ["444444"], { tokens: ["ok"], fetchFn, now: new Date(t0.getTime() + 25 * 3600_000) });
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });

  it("gagal jaringan tidak melempar error", async () => {
    const fetchFn = vi.fn(async () => { throw new Error("timeout"); });
    const names = await resolveAdNames(db, ["555555"], { tokens: ["ok"], fetchFn, now: new Date() });
    expect(names.size).toBe(0);
  });
});
