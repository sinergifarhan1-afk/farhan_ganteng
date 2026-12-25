import { expect, test } from "vitest";
import { can, permForPath, homeFor, ROLES } from "@/lib/admin/roles";
import { adminGate, requireAdminWith } from "@/lib/admin/auth";

test("matriks hak akses per role", () => {
  expect(ROLES).toEqual(["superadmin", "supervisor", "cs"]);
  for (const p of ["orders", "leads", "reviews", "live", "catalog", "store", "checkout", "accounts"] as const) expect(can("superadmin", p)).toBe(true);
  for (const p of ["orders", "leads", "reviews", "live", "catalog", "store"] as const) expect(can("supervisor", p)).toBe(true);
  expect(can("supervisor", "checkout")).toBe(false);
  expect(can("supervisor", "accounts")).toBe(false);
  for (const p of ["orders", "leads", "reviews", "live"] as const) expect(can("cs", p)).toBe(true);
  for (const p of ["catalog", "store", "checkout", "accounts"] as const) expect(can("cs", p)).toBe(false);
  expect(can("superadmin", "analytics")).toBe(true);
  expect(can("supervisor", "analytics")).toBe(true);
  expect(can("cs", "analytics")).toBe(false);
  expect(permForPath("/admin/perilaku")).toBe("analytics");
});

test("halaman admin dipetakan ke hak akses; halaman tak dikenal hanya superadmin", () => {
  expect(permForPath("/admin")).toBe("any");
  expect(permForPath("/admin/password")).toBe("any");
  expect(permForPath("/admin/menu")).toBe("any");
  expect(permForPath("/admin/order/12")).toBe("orders");
  expect(permForPath("/admin/calon-pembeli")).toBe("leads");
  expect(permForPath("/admin/ulasan/baru")).toBe("reviews");
  expect(permForPath("/admin/sesi-live")).toBe("live");
  for (const p of ["/admin/produk/3", "/admin/kategori", "/admin/rutinitas", "/admin/impor"]) expect(permForPath(p)).toBe("catalog");
  expect(permForPath("/admin/pengaturan")).toBe("store");
  expect(permForPath("/admin/popup")).toBe("store");
  expect(permForPath("/admin/pengaturan-checkout")).toBe("checkout");
  expect(permForPath("/admin/akun")).toBe("accounts");
  expect(permForPath("/admin/halaman-baru")).toBe("accounts");
  expect(permForPath("/admin/orderx")).toBe("accounts");
});

test("halaman awal per role", () => {
  expect(homeFor("cs")).toBe("/admin/order");
  expect(homeFor("supervisor")).toBe("/admin/produk");
  expect(homeFor("superadmin")).toBe("/admin/produk");
});

test("gerbang proxy: login, diizinkan, atau dilarang", () => {
  expect(adminGate("/admin/login", null)).toBe("allow");
  expect(adminGate("/admin/loginx", null)).toBe("login");
  expect(adminGate("/admin/order/5", null)).toBe("login");
  expect(adminGate("/admin/order/5", "cs")).toBe("allow");
  expect(adminGate("/admin/produk", "cs")).toBe("forbidden");
  expect(adminGate("/admin/popup", "cs")).toBe("forbidden");
  expect(adminGate("/admin/popup", "supervisor")).toBe("allow");
  expect(adminGate("/admin/pengaturan-checkout", "supervisor")).toBe("forbidden");
  expect(adminGate("/admin/akun", "supervisor")).toBe("forbidden");
  expect(adminGate("/admin/akun", "superadmin")).toBe("allow");
  expect(adminGate("/admin/password", "cs")).toBe("allow");
});

test("requireAdminWith memeriksa sesi, role, dan hak akses aksi", async () => {
  const role = async (e: string) => (e === "cs@x.id" ? "cs" : e === "boss@x.id" ? "superadmin" : null) as never;
  await expect(requireAdminWith(async () => null, role)).rejects.toThrow(/Tidak diizinkan/);
  await expect(requireAdminWith(async () => ({ email: "orang@x.id" }), role)).rejects.toThrow(/Tidak diizinkan/);
  expect(await requireAdminWith(async () => ({ email: "CS@x.id" }), role, "orders")).toEqual({ email: "cs@x.id", role: "cs" });
  await expect(requireAdminWith(async () => ({ email: "cs@x.id" }), role, "catalog")).rejects.toThrow(/tidak punya akses/);
  expect(await requireAdminWith(async () => ({ email: "boss@x.id" }), role, "accounts")).toEqual({ email: "boss@x.id", role: "superadmin" });
});
