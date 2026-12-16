import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import { CHECKOUT_DEFAULTS, type CheckoutSettings } from "@/lib/checkout/config";
import { rajaOngkir } from "@/lib/checkout/shipping/rajaongkir";
import { lincah } from "@/lib/checkout/shipping/lincah";
import { getRates, shippingProvider, ShippingError } from "@/lib/checkout/shipping";

let db: Db;
beforeEach(async () => { ({ db } = await createTestDb()); });

type Call = { url: string; init: RequestInit };
function fakeFetch(handler: (url: string, init: RequestInit) => { status?: number; body: unknown }) {
  const calls: Call[] = [];
  const fn = (async (input: string | URL, init: RequestInit = {}) => {
    const url = String(input);
    calls.push({ url, init });
    const r = handler(url, init);
    return new Response(JSON.stringify(r.body), { status: r.status ?? 200, headers: { "content-type": "application/json" } });
  }) as typeof fetch;
  return { fn, calls };
}
const settings = (over: Partial<CheckoutSettings> = {}): CheckoutSettings => ({ ...CHECKOUT_DEFAULTS, rajaongkir_origin_id: "999", ...over });
const pkg = { weight_grams: 400, value: 200000, dimensions: [10, 10, 10] as [number, number, number] };

describe("RajaOngkir", () => {
  it("tarif: form-urlencoded, header key, hasil termurah, lalu cache", async () => {
    const f = fakeFetch(() => ({ body: { data: [
      { code: "jnt", service: "EZ", cost: 18000, etd: "1-2 day" },
      { code: "jne", service: "REG", cost: 15000, etd: "2-3 day" },
      { code: "jne", service: "YES", cost: 0, etd: "1" },
    ] } }));
    const ro = rajaOngkir({ key: "K", settings: settings(), db, fetch: f.fn });
    const rates = await ro.rates("123", pkg);
    expect(rates.map((r) => r.key)).toEqual(["jne_reg", "jnt_ez"]);
    expect(rates[0]).toEqual({ key: "jne_reg", courier: "jne", courier_name: "JNE", service: "REG", service_name: "REG", cost: 15000, etd: "2-3" });
    const body = new URLSearchParams(String(f.calls[0].init.body));
    expect(Object.fromEntries(body)).toEqual({ origin: "999", destination: "123", weight: "400", courier: "jne:jnt", price: "lowest" });
    expect((f.calls[0].init.headers as Record<string, string>).key).toBe("K");
    expect(f.calls[0].url).toBe("https://rajaongkir.komerce.id/api/v1/calculate/domestic-cost");
    await ro.rates("123", pkg);
    expect(f.calls.length).toBe(1);
  });

  it("cari kecamatan: <3 huruf tanpa request, 404 = kosong, label rapi", async () => {
    const f = fakeFetch((url) => (url.includes("search=zzz") ? { status: 404, body: { meta: { message: "Not found" } } }
      : { body: { data: [{ id: 77, label: "TEBET BARAT, TEBET, JAKARTA SELATAN, DKI JAKARTA, 12810" }] } }));
    const ro = rajaOngkir({ key: "K", settings: settings(), db, fetch: f.fn });
    expect(await ro.searchDistricts("te")).toEqual([]);
    expect(f.calls.length).toBe(0);
    expect(await ro.searchDistricts("zzz")).toEqual([]);
    expect(await ro.searchDistricts("tebet")).toEqual([{ code: "77", label: "Tebet Barat, Tebet, Jakarta Selatan, Dki Jakarta, 12810" }]);
  });

  it("origin kosong atau kunci kosong = error", async () => {
    const f = fakeFetch(() => ({ body: {} }));
    await expect(rajaOngkir({ key: "K", settings: settings({ rajaongkir_origin_id: "" }), db, fetch: f.fn }).rates("1", pkg)).rejects.toBeInstanceOf(ShippingError);
    await expect(rajaOngkir({ key: "", settings: settings(), db, fetch: f.fn }).searchDistricts("tebet")).rejects.toBeInstanceOf(ShippingError);
  });

  it("HTTP error membawa pesan meta", async () => {
    const f = fakeFetch(() => ({ status: 401, body: { meta: { message: "Invalid Api key" } } }));
    await expect(rajaOngkir({ key: "K", settings: settings(), db, fetch: f.fn }).rates("1", pkg)).rejects.toThrow("Invalid Api key");
  });
});

describe("Lincah", () => {
  const s = settings({ shipping_provider: "lincah", origin_district_code: "ORG" });
  it("tarif: body /ongkir, biaya afterDiscount/1000, header partner-id", async () => {
    const f = fakeFetch(() => ({ body: { data: [{ code: "jne", name: "JNE", costs: [{ service: "REG", service_name: "Reguler", cost: { afterDiscount: 15000000, etd: "2-3" } }] }] } }));
    const lc = lincah({ token: "T", partnerId: "P", settings: s, db, fetch: f.fn });
    const rates = await lc.rates("DST", pkg);
    expect(rates).toEqual([{ key: "jne_reg", courier: "jne", courier_name: "JNE", service: "REG", service_name: "Reguler", cost: 15000, etd: "2-3" }]);
    const body = JSON.parse(String(f.calls[0].init.body));
    expect(body).toMatchObject({ isPickup: true, isCod: false, weight: 400, packagePrice: 200000, origin: { code: "ORG" }, destination: { code: "DST" } });
    expect(f.calls[0].url).toBe("https://dev-api.lincah.id/openapi/ongkir");
    expect((f.calls[0].init.headers as Record<string, string>)["partner-id"]).toBe("P");
  });
});

describe("getRates", () => {
  it("buang layanan tersembunyi dan isi estimasi", async () => {
    const provider = { searchDistricts: async () => [], rates: async () => [
      { key: "jnt_jtr", courier: "jnt", courier_name: "JNT", service: "JTR", service_name: "JTR", cost: 9000, etd: "3" },
      { key: "jne_reg", courier: "jne", courier_name: "JNE", service: "REG", service_name: "REG", cost: 15000, etd: "2-3" },
    ] };
    const r = await getRates(provider, settings(), "1", pkg, "Kab. Jayapura, Papua");
    expect(r.map((x) => [x.key, x.etd])).toEqual([["jne_reg", "2-6"]]);
  });
  it("memilih penyedia dari pengaturan", () => {
    const secrets = { midtrans: { serverKey: "", clientKey: "", production: false }, rajaongkirKey: "K", lincah: { token: "", partnerId: "", webhookSecret: "" }, siteUrl: "" };
    expect(shippingProvider(settings(), secrets, db).name).toBe("rajaongkir");
    expect(shippingProvider(settings({ shipping_provider: "lincah" }), secrets, db).name).toBe("lincah");
  });
});

describe("ingatan kecamatan", () => {
  it("menyimpan label per penyedia + kode", async () => {
    const { rememberDistricts, districtLabel } = await import("@/lib/checkout/shipping");
    await rememberDistricts(db, "rajaongkir", [{ code: "77", label: "Tebet" }]);
    expect(await districtLabel(db, "rajaongkir", "77")).toBe("Tebet");
    expect(await districtLabel(db, "lincah", "77")).toBeNull();
    expect(await districtLabel(db, "rajaongkir", "78")).toBeNull();
  });
});
