import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import { checkoutSecrets, getCheckoutSettings, saveCheckoutSettings } from "@/lib/checkout/config";

let db: Db;
beforeEach(async () => { ({ db } = await createTestDb()); });

describe("pengaturan checkout", () => {
  it("default sama dengan plugin, ongkir RajaOngkir", async () => {
    const s = await getCheckoutSettings(db);
    expect(s.service_fee_percent).toBe(4);
    expect(s.cod_enabled).toBe(true);
    expect(s.shipping_provider).toBe("rajaongkir");
    expect(s.hide_services).toBe("JTR, SPS");
    expect(s.rajaongkir_couriers).toBe("jne:jnt");
  });

  it("menyimpan dan membaca kembali", async () => {
    await saveCheckoutSettings(db, { service_fee_percent: 5, cod_enabled: false, rajaongkir_origin_id: "123", admin_whatsapp: "0812-345" });
    const s = await getCheckoutSettings(db);
    expect(s.service_fee_percent).toBe(5);
    expect(s.cod_enabled).toBe(false);
    expect(s.rajaongkir_origin_id).toBe("123");
    expect(s.admin_whatsapp).toBe("0812-345");
  });

  it("menolak nilai tidak valid dan kunci asing", async () => {
    await expect(saveCheckoutSettings(db, { service_fee_percent: -1 })).rejects.toThrow();
    await expect(saveCheckoutSettings(db, { shipping_provider: "x" as never })).rejects.toThrow();
    await expect(saveCheckoutSettings(db, { midtrans_server_key: "rahasia" } as never)).rejects.toThrow();
  });
});

describe("checkoutSecrets", () => {
  it("membaca env", () => {
    const s = checkoutSecrets({ MIDTRANS_PRODUCTION: "yes", MIDTRANS_SERVER_KEY: "SK", MIDTRANS_CLIENT_KEY: "CK", SITE_URL: "https://reglowindonesia.com/" });
    expect(s.midtrans).toEqual({ serverKey: "SK", clientKey: "CK", production: true });
    expect(s.siteUrl).toBe("https://reglowindonesia.com");
    expect(s.rajaongkirKey).toBe("");
  });
  it("produksi hanya bila 'yes'", () => {
    expect(checkoutSecrets({}).midtrans.production).toBe(false);
  });
});
