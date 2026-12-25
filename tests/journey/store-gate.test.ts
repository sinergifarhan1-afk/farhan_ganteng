import { afterEach, expect, test, vi } from "vitest";

const touched = vi.hoisted(() => vi.fn());
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("NOT_FOUND"); }, useRouter: () => ({}) }));
vi.mock("@/lib/db/server", () => ({ db: () => { touched(); throw new Error("database disentuh"); } }));
vi.mock("@/lib/admin/session", () => ({ requireAdmin: async () => ({ email: "admin@example.com", role: "superadmin" }) }));
vi.mock("@/components/admin/journey-editor", () => ({ JourneyEditor: () => null }));

import * as actions from "@/app/admin/journey-actions";
import JourneyDetailPage from "@/app/admin/(panel)/journey/[id]/page";
import JourneyPage from "@/app/admin/(panel)/journey/page";
import TasksPage from "@/app/admin/(panel)/tugas-cs/page";
import { STORE_LIST } from "@/lib/store/site";

afterEach(() => { vi.unstubAllEnvs(); touched.mockClear(); });

test("hanya bydokshin.com yang memakai journey", () => {
  expect(STORE_LIST.filter((s) => s.journeys).map((s) => s.id)).toEqual(["ceritacantikku"]);
});

test.each(["reglow", "mybeautyspace", "", "tidak-dikenal"])("STORE_ID=%s: halaman 404 dan aksi ditolak tanpa menyentuh database", async (id) => {
  vi.stubEnv("STORE_ID", id);
  await expect(JourneyPage()).rejects.toThrow("NOT_FOUND");
  await expect(JourneyDetailPage({ params: Promise.resolve({ id: "1" }) })).rejects.toThrow("NOT_FOUND");
  await expect(TasksPage()).rejects.toThrow("NOT_FOUND");
  const all = Object.values(actions) as unknown as ((...a: unknown[]) => Promise<{ ok: boolean; error?: string }>)[];
  expect(all).toHaveLength(10);
  for (const fn of all) expect(await fn(1, {}, {})).toEqual({ ok: false, error: "Journey tidak tersedia di toko ini." });
  expect(touched).not.toHaveBeenCalled();
});

test("bydokshin.com tetap dilayani", async () => {
  vi.stubEnv("STORE_ID", "ceritacantikku");
  await expect(JourneyPage()).rejects.toThrow("database disentuh");
});
