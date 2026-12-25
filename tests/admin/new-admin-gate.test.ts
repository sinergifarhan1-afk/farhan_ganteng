import { readFileSync } from "node:fs";
import { isValidElement } from "react";
import { afterEach, expect, test, vi } from "vitest";

vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("404"); }, redirect: () => {}, usePathname: () => "/admin", useRouter: () => ({}) }));
vi.mock("next/font/google", () => ({ Inter: () => ({ variable: "inter" }), JetBrains_Mono: () => ({ variable: "code" }) }));
vi.mock("@/lib/admin/session", () => ({ requireAdmin: async () => ({ email: "admin@example.com", role: "superadmin" }) }));

import { adminGate } from "@/lib/admin/auth";
import { STORE_LIST } from "@/lib/store/site";

afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });
const OTHERS = ["reglow", "mybeautyspace", "", "tidak-dikenal"];
const className = (el: unknown) => (isValidElement<{ className?: string }>(el) ? el.props.className : undefined);

test("hanya bydokshin.com yang memakai desain admin baru", () => {
  expect(STORE_LIST.filter((s) => s.newAdmin).map((s) => s.id)).toEqual(["ceritacantikku"]);
});

test.each(OTHERS)("STORE_ID=%s: login, layout, judul, dan hak akses tetap yang lama; /admin/menu 404", async (id) => {
  vi.stubEnv("STORE_ID", id);
  const root = await import("@/app/admin/layout");
  expect(root.metadata.title).toBe("Reglow Admin");
  expect(className(root.default({ children: null }))).toBe("min-h-screen");
  const { LoginPage } = await import("@/components/admin/login-page");
  const login = (await import("@/app/admin/login/page")).default();
  expect(login.type).toBe(LoginPage);
  await expect((await import("@/app/admin/(panel)/menu/page")).default()).rejects.toThrow("404");
  expect(adminGate("/admin/menu", "cs")).toBe("forbidden"); // sama seperti sebelum halaman ini ada
});

test("bydokshin.com memakai login, layout, dan halaman menu baru", async () => {
  vi.stubEnv("STORE_ID", "ceritacantikku");
  const root = await import("@/app/admin/layout");
  expect(root.metadata.title).toBe("Admin bydokshin.com");
  expect(className(root.default({ children: null }))).toContain("adm");
  const NewLogin = (await import("@/components/admin-new/pages/login")).default;
  expect((await import("@/app/admin/login/page")).default().type).toBe(NewLogin);
  expect(isValidElement(await (await import("@/app/admin/(panel)/menu/page")).default())).toBe(true);
  expect(adminGate("/admin/menu", "cs")).toBe("allow");
});

test("semua aturan CSS desain baru dibatasi ke .adm", () => {
  const css = readFileSync("app/admin/admin-new.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const stack: string[] = [];
  const loose: string[] = [];
  for (const [, head, end] of css.matchAll(/([^{};]*)([{};])/g)) {
    if (end === "}") { stack.pop(); continue; }
    if (end === ";") continue;
    const sel = head.trim();
    const at = sel.startsWith("@") || stack.some((s) => s.startsWith("@keyframes"));
    if (!at && !/^(\.adm|:where\(\.adm\))(\s|$)/.test(sel) && !stack.some((s) => s === ":where(.adm)")) loose.push(sel);
    stack.push(sel);
  }
  expect(loose).toEqual([]);
});
