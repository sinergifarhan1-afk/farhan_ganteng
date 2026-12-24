import { beforeEach, expect, test } from "vitest";
import type { Db } from "@/lib/db/sql";
import { listAccounts, removeAccount, roleOf, saveAccount } from "@/lib/admin/accounts";
import { createTestDb } from "../db/harness";

let db: Db;
const ENV = "rene@x.id, Boss2@x.id";
beforeEach(async () => { ({ db } = await createTestDb()); });

test("email di ADMIN_EMAILS selalu superadmin; lainnya dari tabel; tak terdaftar = null", async () => {
  expect(await roleOf(db, "RENE@x.id", ENV)).toBe("superadmin");
  expect(await roleOf(db, "cs@x.id", ENV)).toBeNull();
  await saveAccount(db, { email: " CS@x.id ", role: "cs" }, ENV);
  expect(await roleOf(db, "cs@x.id", ENV)).toBe("cs");
  await saveAccount(db, { email: "cs@x.id", role: "supervisor" }, ENV);
  expect(await roleOf(db, "cs@x.id", ENV)).toBe("supervisor");
});

test("daftar akun memuat akun env (tidak bisa diubah) dan akun tabel", async () => {
  await saveAccount(db, { email: "cs@x.id", role: "cs" }, ENV);
  expect(await listAccounts(db, ENV)).toEqual([
    { email: "rene@x.id", role: "superadmin", fixed: true },
    { email: "boss2@x.id", role: "superadmin", fixed: true },
    { email: "cs@x.id", role: "cs", fixed: false },
  ]);
});

test("validasi: email & role wajib benar; akun env dan diri sendiri tidak bisa diubah/dihapus", async () => {
  await expect(saveAccount(db, { email: "bukan-email", role: "cs" }, ENV)).rejects.toThrow(/Email/);
  await expect(saveAccount(db, { email: "a@x.id", role: "owner" as never }, ENV)).rejects.toThrow(/Role/);
  await expect(saveAccount(db, { email: "rene@x.id", role: "cs" }, ENV)).rejects.toThrow(/ADMIN_EMAILS/);
  await saveAccount(db, { email: "cs@x.id", role: "cs" }, ENV);
  await expect(removeAccount(db, "rene@x.id", ENV, "boss2@x.id")).rejects.toThrow(/ADMIN_EMAILS/);
  await expect(removeAccount(db, "cs@x.id", ENV, "CS@x.id")).rejects.toThrow(/sendiri/);
  await removeAccount(db, "cs@x.id", ENV, "rene@x.id");
  expect(await roleOf(db, "cs@x.id", ENV)).toBeNull();
});

test("tabel dibuat otomatis bila belum ada (server tanpa migrasi)", async () => {
  await db.query("drop table admin_users");
  expect(await roleOf(db, "cs@x.id", ENV)).toBeNull();
  await saveAccount(db, { email: "cs@x.id", role: "cs" }, ENV);
  expect(await roleOf(db, "cs@x.id", ENV)).toBe("cs");
});

test("akun admin terpisah per toko: daftar, role, dan hapus hanya berlaku di toko itu", async () => {
  await saveAccount(db, { email: "cs@x.id", role: "cs" }, ENV, "mybeautyspace");
  await saveAccount(db, { email: "spv@x.id", role: "supervisor" }, ENV, "reglow");
  await saveAccount(db, { email: "spv@x.id", role: "cs" }, ENV, "ceritacantikku");
  expect(await roleOf(db, "cs@x.id", ENV, "mybeautyspace")).toBe("cs");
  expect(await roleOf(db, "cs@x.id", ENV, "reglow")).toBeNull();
  expect(await roleOf(db, "spv@x.id", ENV, "reglow")).toBe("supervisor");
  expect(await roleOf(db, "spv@x.id", ENV, "ceritacantikku")).toBe("cs");
  expect(await roleOf(db, "rene@x.id", ENV, "ceritacantikku")).toBe("superadmin");
  expect((await listAccounts(db, ENV, "mybeautyspace")).filter((a) => !a.fixed).map((a) => a.email)).toEqual(["cs@x.id"]);
  expect((await listAccounts(db, ENV, "reglow")).filter((a) => !a.fixed).map((a) => a.email)).toEqual(["spv@x.id"]);
  await removeAccount(db, "spv@x.id", ENV, "rene@x.id", "reglow");
  expect(await roleOf(db, "spv@x.id", ENV, "reglow")).toBeNull();
  expect(await roleOf(db, "spv@x.id", ENV, "ceritacantikku")).toBe("cs");
});
