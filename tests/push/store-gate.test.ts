import { afterEach, expect, test, vi } from "vitest";

const touched = vi.hoisted(() => vi.fn());
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/cache", () => ({ updateTag: () => {} }));
vi.mock("@/lib/db/server", () => ({ db: () => { touched(); throw new Error("database disentuh"); } }));
vi.mock("@/lib/push/cached", () => ({ cachedPopups: async () => { touched(); return { popups: [], key: "" }; } }));
vi.mock("@/lib/admin/session", () => ({ requireAdmin: async () => ({ email: "admin@example.com", role: "superadmin" }) }));

import { GET as manifest } from "@/app/api/push/manifest/route";
import { GET as popups, POST as count } from "@/app/api/push/popup/route";
import { POST as subscribe } from "@/app/api/push/subscribe/route";
import * as actions from "@/app/admin/push-actions";
import { STORE_LIST } from "@/lib/store/site";

afterEach(() => { vi.unstubAllEnvs(); touched.mockClear(); });
const post = () => new Request("https://toko.test/api/push", { method: "POST", body: "{}" });

test("hanya bydokshin.com yang memakai pop-up", () => {
  expect(STORE_LIST.filter((s) => s.popups).map((s) => s.id)).toEqual(["ceritacantikku"]);
});

test.each(["reglow", "mybeautyspace", "", "tidak-dikenal"])("STORE_ID=%s: API 404 dan aksi admin ditolak tanpa menyentuh database", async (id) => {
  vi.stubEnv("STORE_ID", id);
  for (const r of [await manifest(), await popups(), await count(post()), await subscribe(post())]) expect(r.status).toBe(404);
  const all = Object.values(actions) as unknown as ((...a: unknown[]) => Promise<{ ok: boolean; error?: string }>)[];
  expect(all).toHaveLength(7);
  for (const fn of all) expect(await fn(1, {}, {})).toEqual({ ok: false, error: "Pop-up dan notifikasi tidak tersedia di toko ini." });
  expect(touched).not.toHaveBeenCalled();
});

test("bydokshin.com tetap dilayani", async () => {
  vi.stubEnv("STORE_ID", "ceritacantikku");
  expect((await manifest()).status).toBe(200);
  expect((await popups()).status).toBe(200);
  expect(touched).toHaveBeenCalled();
});
