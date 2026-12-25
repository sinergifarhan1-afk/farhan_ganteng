import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import {
  changePassword, createSetupLink, customerByPhone, customerOrders, ensureCustomer, login, logout, normalizePhone,
  sessionCustomer, setupLinkCustomer, redeemSetupLink,
} from "@/lib/customer/account";

let db: Db;
const NOW = new Date("2026-12-18T05:00:00Z");
beforeEach(async () => { ({ db } = await createTestDb()); });

describe("nomor WhatsApp", () => {
  it("disamakan ke format 62", () => {
    expect(normalizePhone("0812-3456-7890")).toBe("6281234567890");
    expect(normalizePhone("+62 812 3456 7890")).toBe("6281234567890");
    expect(normalizePhone("812345678")).toBe("62812345678");
    expect(normalizePhone("abc")).toBe("");
  });
});

describe("akun pelanggan", () => {
  it("dibuat sekali per nomor & toko; belum bisa login sebelum password dibuat lewat link", async () => {
    const a = await ensureCustomer(db, "reglow", "081234567890", "Rina", NOW);
    expect(a).toMatchObject({ created: true, needsSetup: true });
    const b = await ensureCustomer(db, "reglow", "+62 812-3456-7890", "Rina", NOW);
    expect(b).toMatchObject({ id: a.id, created: false, needsSetup: true });
    expect((await ensureCustomer(db, "ceritacantikku", "081234567890", "Rina", NOW)).id).not.toBe(a.id);
    expect(await login(db, "reglow", "081234567890", "", NOW)).toBeNull();
  });

  it("link buat password: sekali pakai, berlaku 72 jam, link lama tetap berlaku sampai password dibuat, lalu langsung masuk", async () => {
    const a = await ensureCustomer(db, "reglow", "081234567890", "Rina", NOW);
    const old = await createSetupLink(db, a.id, NOW);
    const t = await createSetupLink(db, a.id, NOW);
    expect((await setupLinkCustomer(db, old, NOW))?.phone).toBe("6281234567890");
    expect((await setupLinkCustomer(db, t, NOW))?.phone).toBe("6281234567890");
    expect(await setupLinkCustomer(db, t, new Date(NOW.getTime() + 73 * 3600000))).toBeNull();
    await expect(redeemSetupLink(db, t, "pendek", NOW)).rejects.toThrow("minimal 8");
    const s = await redeemSetupLink(db, t, "rahasiaku1", NOW);
    expect((await sessionCustomer(db, s.token, NOW))?.must_change).toBe(false);
    await expect(redeemSetupLink(db, old, "rahasiaku2", NOW)).rejects.toThrow("Link sudah tidak berlaku");
    await expect(redeemSetupLink(db, t, "rahasiaku2", NOW)).rejects.toThrow("Link sudah tidak berlaku");
    expect((await ensureCustomer(db, "reglow", "081234567890", "Rina", NOW)).needsSetup).toBe(false);
  });

  it("login dengan nomor + password, sesi 30 hari, logout mengakhiri sesi", async () => {
    const a = await ensureCustomer(db, "reglow", "081234567890", "Rina", NOW);
    await redeemSetupLink(db, await createSetupLink(db, a.id, NOW), "rahasiaku1", NOW);
    expect(await login(db, "reglow", "081234567890", "salah123", NOW)).toBeNull();
    const s = await login(db, "reglow", "0812 3456 7890", "rahasiaku1", NOW);
    expect(s?.token).toMatch(/^[A-Za-z0-9_-]{40,}$/);
    expect((await sessionCustomer(db, s!.token, NOW))?.phone).toBe("6281234567890");
    expect(await sessionCustomer(db, s!.token, new Date(NOW.getTime() + 31 * 86400000))).toBeNull();
    await logout(db, s!.token);
    expect(await sessionCustomer(db, s!.token, NOW)).toBeNull();
  });

  it("ganti password: wajib password lama benar & minimal 8 karakter", async () => {
    const a = await ensureCustomer(db, "reglow", "081234567890", "Rina", NOW);
    await redeemSetupLink(db, await createSetupLink(db, a.id, NOW), "rahasiaku1", NOW);
    await expect(changePassword(db, a.id, "keliru", "passwordbaru")).rejects.toThrow("Password lama salah");
    await expect(changePassword(db, a.id, "rahasiaku1", "pendek")).rejects.toThrow("minimal 8");
    await changePassword(db, a.id, "rahasiaku1", "passwordbaru");
    expect(await login(db, "reglow", "081234567890", "passwordbaru", NOW)).not.toBeNull();
    expect((await customerByPhone(db, "reglow", "081234567890"))?.must_change).toBe(false);
  });

  it("daftar pesanan berdasarkan nomor WhatsApp & toko, terbaru dulu", async () => {
    const ins = (code: string, phone: string, store: string, at: string) => db.query(
      `insert into orders (order_code, customer_name, customer_phone, address, district_code, total, items, store_id, created_at)
       values ($1, 'Rina', $2, 'Jl. A', '1', 1000, '[]', $3, $4)`, [code, phone, store, at]);
    await ins("RGI-1", "081234567890", "reglow", "2026-12-01T00:00:00Z");
    await ins("RGI-2", "6281234567890", "reglow", "2026-12-10T00:00:00Z");
    await ins("RGI-3", "081111111111", "reglow", "2026-12-11T00:00:00Z");
    await ins("CCK-1", "081234567890", "ceritacantikku", "2026-12-12T00:00:00Z");
    expect((await customerOrders(db, "reglow", "6281234567890")).map((o) => o.order_code)).toEqual(["RGI-2", "RGI-1"]);
  });
});
