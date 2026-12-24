import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import { checkoutSecrets } from "@/lib/checkout/config";
import { loadCheckoutSecrets, saveSecrets, secretStatus, storedSecrets } from "@/lib/checkout/secrets";

let db: Db;
let pg: PGlite;
afterEach(() => { vi.unstubAllEnvs(); });
beforeEach(async () => { ({ db, pg } = await createTestDb()); });

describe("kunci dari admin", () => {
  it("menyimpan, merapikan spasi, dan mengabaikan isian kosong", async () => {
    await saveSecrets(db, { MIDTRANS_SERVER_KEY: "  Mid-server-ABCD1234  ", RAJAONGKIR_API_KEY: "" });
    expect(await storedSecrets(db)).toEqual({ MIDTRANS_SERVER_KEY: "Mid-server-ABCD1234" });
    await saveSecrets(db, { MIDTRANS_SERVER_KEY: "" });
    expect((await storedSecrets(db)).MIDTRANS_SERVER_KEY).toBe("Mid-server-ABCD1234");
  });

  it("menghapus kunci yang diminta", async () => {
    await saveSecrets(db, { RAJAONGKIR_API_KEY: "RO-1234" });
    await saveSecrets(db, {}, ["RAJAONGKIR_API_KEY"]);
    expect(await storedSecrets(db)).toEqual({});
  });

  it("menolak kunci asing atau berisi spasi", async () => {
    await expect(saveSecrets(db, { SUPABASE_SERVICE_ROLE_KEY: "x" } as never)).rejects.toThrow();
    await expect(saveSecrets(db, { MIDTRANS_CLIENT_KEY: "ab cd" })).rejects.toThrow();
  });

  it("Vercel (env) mengalahkan admin; admin dipakai bila env kosong", async () => {
    await saveSecrets(db, { MIDTRANS_SERVER_KEY: "DB-SK", MIDTRANS_CLIENT_KEY: "DB-CK", RAJAONGKIR_API_KEY: "DB-RO", LINCAH_WEBHOOK_SECRET: "DB-W" });
    const s = await loadCheckoutSecrets(db, { MIDTRANS_SERVER_KEY: "ENV-SK", MIDTRANS_PRODUCTION: "yes" });
    expect(s.midtrans).toEqual({ serverKey: "ENV-SK", clientKey: "DB-CK", production: true });
    expect(s.rajaongkirKey).toBe("DB-RO");
    expect(s.lincah.webhookSecret).toBe("DB-W");
    expect(checkoutSecrets({}, { RAJAONGKIR_API_KEY: "X" }).rajaongkirKey).toBe("X");
  });

  it("status hanya menampilkan 4 karakter terakhir dan sumbernya", async () => {
    await saveSecrets(db, { MIDTRANS_SERVER_KEY: "Mid-server-ABCD1234" });
    const st = secretStatus({ RAJAONGKIR_API_KEY: "ENVKEY99" }, await storedSecrets(db));
    expect(st.MIDTRANS_SERVER_KEY).toEqual({ source: "admin", hint: "1234" });
    expect(st.RAJAONGKIR_API_KEY).toEqual({ source: "vercel", hint: "EY99" });
    expect(st.MIDTRANS_CLIENT_KEY).toEqual({ source: "none", hint: "" });
    expect(JSON.stringify(st)).not.toContain("Mid-server");
  });

  it("kunci SCS: terpisah per toko, isian admin menang atas Vercel, hash ditolak", async () => {
    const env = { SCS_API_KEY: "scs_LAMAdariVercel1" };
    expect((await loadCheckoutSecrets(db, env)).scsKey).toBe("scs_LAMAdariVercel1");
    await saveSecrets(db, { SCS_API_KEY: " scs_uCRPkunciContoh123 ", RAJAONGKIR_API_KEY: "RO" });
    expect((await loadCheckoutSecrets(db, env)).scsKey).toBe("scs_uCRPkunciContoh123");
    expect(secretStatus(env, await storedSecrets(db)).SCS_API_KEY).toEqual({ source: "admin", hint: "scs_uCRP" });
    vi.stubEnv("STORE_ID", "mybeautyspace");
    expect(await storedSecrets(db)).toEqual({ RAJAONGKIR_API_KEY: "RO" });
    await saveSecrets(db, { SCS_API_KEY: "scs_MBSxkunciContoh123" });
    await saveSecrets(db, {}, ["SCS_API_KEY"]);
    vi.stubEnv("STORE_ID", "reglow");
    expect((await storedSecrets(db)).SCS_API_KEY).toBe("scs_uCRPkunciContoh123");
    for (const bad of ["01618c377407afc0ddc476078e71b5d3", "scs_uCRP", "X-Api-Key:scs_uCRPkunciContoh123"]) {
      await expect(saveSecrets(db, { SCS_API_KEY: bad })).rejects.toThrow(/berawalan scs_/);
    }
  });

  it("anon tidak bisa membaca tabel kunci", async () => {
    await saveSecrets(db, { MIDTRANS_SERVER_KEY: "SK" });
    await pg.exec("set role anon");
    try {
      await expect(pg.query("select * from secrets")).rejects.toThrow(/permission denied/);
    } finally { await pg.exec("reset role"); }
  });
});
