import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import { createSetupLink, customerByPhone, ensureCustomer, redeemSetupLink } from "@/lib/customer/account";
import { loginHandler, logoutHandler, profileHandler, resetAkunMemory, setupHandler, trackHandler } from "@/lib/customer/http";

let db: Db, pw: string;
const NOW = new Date("2026-12-18T05:00:00Z");
beforeEach(async () => {
  ({ db } = await createTestDb());
  resetAkunMemory();
  const a = await ensureCustomer(db, "reglow", "081234567890", "Rina", NOW);
  pw = "rahasiaku1";
  await redeemSetupLink(db, await createSetupLink(db, a.id, NOW), pw, NOW);
  await db.query(`insert into orders (order_code, customer_name, customer_phone, address, district_code, total, items, store_id, resi, lincah_order_id)
    values ('RGI-A', 'Rina', '081234567890', 'Jl', '1', 1, '[]', 'reglow', 'JX1', 'L-1'), ('RGI-B', 'Budi', '081111111111', 'Jl', '1', 1, '[]', 'reglow', '', 'L-2')`);
});
const ctx = () => ({ db, store: "reglow", now: () => NOW, track: async (id: string) => ({ data: { history: [{ date: "2026-12-03", desc: "Diantar " + id }] } }) });
const post = (url: string, b: unknown, cookie = "") => new Request("https://x.test" + url, { method: "POST", body: JSON.stringify(b), headers: { cookie, "x-forwarded-for": "1.2.3.4" } });

describe("API akun", () => {
  it("login benar → cookie httpOnly; salah → 401", async () => {
    expect((await loginHandler(post("/api/akun/login", { phone: "0812 3456 7890", password: "x" }), ctx())).status).toBe(401);
    const r = await loginHandler(post("/api/akun/login", { phone: "0812 3456 7890", password: pw }), ctx());
    expect(r.status).toBe(200);
    expect(r.headers.get("set-cookie")).toMatch(/^rg_akun=.+; Path=\/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000$/);
  });

  it("dibatasi setelah 10 percobaan untuk nomor yang sama", async () => {
    for (let i = 0; i < 10; i++) await loginHandler(post("/api/akun/login", { phone: "081234567890", password: "salah" }), ctx());
    expect((await loginHandler(post("/api/akun/login", { phone: "081234567890", password: pw }), ctx())).status).toBe(429);
  });

  it("buat password dari link → cookie sesi; link salah → 400", async () => {
    const b = await ensureCustomer(db, "reglow", "081111111111", "Budi", NOW);
    const t = await createSetupLink(db, b.id, NOW);
    expect((await setupHandler(post("/api/akun/atur", { token: "salah", password: "rahasiabudi" }), ctx())).status).toBe(400);
    const r = await setupHandler(post("/api/akun/atur", { token: t, password: "rahasiabudi" }), ctx());
    expect(r.status).toBe(200);
    expect(r.headers.get("set-cookie")).toMatch(/^rg_akun=.+; Path=\/; HttpOnly/);
    expect((await loginHandler(post("/api/akun/login", { phone: "081111111111", password: "rahasiabudi" }), ctx())).status).toBe(200);
  });

  it("lacak: hanya pesanan sendiri; logout mengakhiri sesi", async () => {
    const r = await loginHandler(post("/api/akun/login", { phone: "081234567890", password: pw }), ctx());
    const cookie = r.headers.get("set-cookie")!.split(";")[0];
    const get = (code: string) => trackHandler(new Request("https://x.test/api/akun/lacak?order=" + code, { headers: { cookie } }), ctx());
    expect(await (await get("RGI-A")).json()).toEqual({ resi: "JX1", courier: "", history: [{ time: "2026-12-03", text: "Diantar L-1", place: "" }] });
    expect((await get("RGI-B")).status).toBe(404);
    await logoutHandler(post("/api/akun/logout", {}, cookie), ctx());
    expect((await get("RGI-A")).status).toBe(401);
  });

  it("edit profil: nama & email tersimpan; validasi; tanpa sesi 401", async () => {
    const lr = await loginHandler(post("/api/akun/login", { phone: "081234567890", password: pw }), ctx());
    const cookie = String(lr.headers.get("set-cookie")).split(";")[0];
    expect((await profileHandler(post("/api/akun/profil", { name: "Rina Ayu" }), ctx())).status).toBe(401);
    expect((await profileHandler(post("/api/akun/profil", { name: "R" }, cookie), ctx())).status).toBe(400);
    expect((await profileHandler(post("/api/akun/profil", { name: "Rina Ayu", email: "bukan-email" }, cookie), ctx())).status).toBe(400);
    const ok = await profileHandler(post("/api/akun/profil", { name: "  Rina   Ayu  ", email: "Rina@Mail.com" }, cookie), ctx());
    expect(ok.status).toBe(200);
    expect(await customerByPhone(db, "reglow", "081234567890")).toMatchObject({ name: "Rina Ayu", email: "rina@mail.com" });
    await profileHandler(post("/api/akun/profil", { name: "Rina Ayu", email: "" }, cookie), ctx());
    expect(await customerByPhone(db, "reglow", "081234567890")).toMatchObject({ email: "" });
  });
});
