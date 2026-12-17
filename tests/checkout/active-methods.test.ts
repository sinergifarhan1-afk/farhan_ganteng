import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import { enabledMethods, midtrans } from "@/lib/checkout/midtrans";
import { activeChannels, withActiveChannels } from "@/lib/checkout/active-methods";
import { CHECKOUT_DEFAULTS } from "@/lib/checkout/config";

let db: Db;
beforeEach(async () => { ({ db } = await createTestDb()); });

const prefs = (chs: [string, boolean][]) => ({ payment_channels: chs.map(([name, enabled]) => ({ name, enabled })) });

describe("metode yang aktif di Midtrans", () => {
  it("hanya metode yang aktif di akun Midtrans yang tampil (dan tetap disaring isian admin)", () => {
    const s = { ...CHECKOUT_DEFAULTS, midtrans_active: ["other_qris", "gopay", "bca_va", "akulaku"] };
    expect(Object.keys(enabledMethods(s))).toEqual(["other_qris", "gopay", "bca_va"]);
    expect(Object.keys(enabledMethods({ ...s, midtrans_enabled_payments: "gopay,bri_va" }))).toEqual(["gopay"]);
  });

  it("daftar Midtrans belum ada / tidak ada yang cocok: tampilkan semua seperti sebelumnya", () => {
    expect(Object.keys(enabledMethods({ ...CHECKOUT_DEFAULTS, midtrans_active: null }))).toHaveLength(10);
    expect(Object.keys(enabledMethods({ ...CHECKOUT_DEFAULTS, midtrans_active: ["akulaku"] }))).toHaveLength(10);
  });

  it("klien membaca Snap Preferences (payment_channels.enabled)", async () => {
    const f = vi.fn(async () => new Response(JSON.stringify(prefs([["gopay", true], ["bca_va", true], ["bni_va", false]])), { status: 200 }));
    const c = midtrans({ serverKey: "SK", production: true, siteUrl: "https://x", fetch: f as unknown as typeof fetch });
    expect(await c.getActiveChannels!()).toEqual(["gopay", "bca_va"]);
    expect(f).toHaveBeenCalledWith("https://app.midtrans.com/snap/v3/merchant-preferences", expect.objectContaining({ headers: expect.objectContaining({ Authorization: "Basic " + Buffer.from("SK:").toString("base64") }) }));
  });

  it("disimpan dan dipakai ulang 6 jam; lewat dari itu diambil lagi; Midtrans gagal = pakai daftar terakhir", async () => {
    const get = vi.fn(async () => ["gopay", "bca_va"]);
    const t0 = new Date("2026-12-17T00:00:00Z");
    expect(await activeChannels(db, { getActiveChannels: get }, t0)).toEqual(["gopay", "bca_va"]);
    expect(await activeChannels(db, { getActiveChannels: get }, new Date(t0.getTime() + 60 * 60_000))).toEqual(["gopay", "bca_va"]);
    expect(get).toHaveBeenCalledTimes(1);
    get.mockRejectedValueOnce(new Error("down"));
    expect(await activeChannels(db, { getActiveChannels: get }, new Date(t0.getTime() + 7 * 60 * 60_000))).toEqual(["gopay", "bca_va"]);
    expect(get).toHaveBeenCalledTimes(2);
    get.mockResolvedValueOnce(["other_qris"]);
    expect(await activeChannels(db, { getActiveChannels: get }, t0, true)).toEqual(["other_qris"]);
  });

  it("tanpa server key: tidak menghubungi Midtrans", async () => {
    const s = await withActiveChannels(db, CHECKOUT_DEFAULTS, { serverKey: "", production: false });
    expect(s.midtrans_active).toBeNull();
  });
});
