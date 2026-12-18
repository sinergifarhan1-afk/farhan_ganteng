import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import {
  changePassword, customerByPhone, customerOrders, ensureCustomer, login, logout, normalizePhone,
  resetPassword, sessionCustomer,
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
  it("dibuat sekali dengan password awal; pesanan berikutnya tidak mengganti password", async () => {
    const a = await ensureCustomer(db, "reglow", "081234567890", "Rina", NOW);
    expect(a.created).toBe(true);
    expect(a.password).toMatch(/^[A-Za-z0-9]{8}$/);
    const b = await ensureCustomer(db, "reglow", "+62 812-3456-7890", "Rina", NOW);
    expect(b).toMatchObject({ id: a.id, created: false, password: null });
    const other = await ensureCustomer(db, "ceritacantikku", "081234567890", "Rina", NOW);
    expect(other.id).not.toBe(a.id);
  });

  it("login dengan nomor + password, sesi berlaku, logout mengakhiri sesi", async () => {
    const a = await ensureCustomer(db, "reglow", "081234567890", "Rina", NOW);
    expect(await login(db, "reglow", "081234567890", "salah123", NOW)).toBeNull();
    const s = await login(db, "reglow", "0812 3456 7890", a.password!, NOW);
    expect(s?.token).toMatch(/^[A-Za-z0-9_-]{40,}$/);
    expect((await sessionCustomer(db, s!.token, NOW))?.phone).toBe("6281234567890");
    expect(await sessionCustomer(db, s!.token, new Date(NOW.getTime() + 31 * 86400000))).toBeNull();
    await logout(db, s!.token);
    expect(await sessionCustomer(db, s!.token, NOW)).toBeNull();
  });

  it("ganti password: wajib password lama benar & minimal 8 karakter; reset membuat password baru", async () => {
    const a = await ensureCustomer(db, "reglow", "081234567890", "Rina", NOW);
    await expect(changePassword(db, a.id, "keliru", "passwordbaru")).rejects.toThrow("Password lama salah");
    await expect(changePassword(db, a.id, a.password!, "pendek")).rejects.toThrow("minimal 8");
    await changePassword(db, a.id, a.password!, "passwordbaru");
    expect(await login(db, "reglow", "081234567890", "passwordbaru", NOW)).not.toBeNull();
    expect((await customerByPhone(db, "reglow", "081234567890"))?.must_change).toBe(false);
    const p = await resetPassword(db, a.id);
    expect(await login(db, "reglow", "081234567890", "passwordbaru", NOW)).toBeNull();
    expect(await login(db, "reglow", "081234567890", p, NOW)).not.toBeNull();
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
