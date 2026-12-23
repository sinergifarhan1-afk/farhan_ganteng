import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import {
  adminMessages, adminReply, adminThreads, customerMessages, customerSend, ensureChatTables, startThread,
} from "@/lib/chat/store";
import { chatMessages, chatSend, chatStart } from "@/lib/chat/http";
import { can, permForPath } from "@/lib/admin/roles";

let db: Db;
beforeEach(async () => {
  ({ db } = await createTestDb());
  await db.query("insert into products (slug, name, price, stock, status) values ('serum','Serum Glow',90000,5,'publish')");
});

describe("chat pembeli", () => {
  it("mulai: nama dan nomor WA wajib, token rahasia tidak disimpan mentah", async () => {
    await expect(startThread(db, { name: "A", phone: "08123" }, "reglow")).rejects.toThrow(/Nama/);
    await expect(startThread(db, { name: "Sari", phone: "123" }, "reglow")).rejects.toThrow(/WhatsApp/);
    const t = await startThread(db, { name: "Sari", phone: "+62 812-3456-7890" }, "reglow");
    expect(t.token.length).toBeGreaterThanOrEqual(30);
    const [row] = await db.query<{ phone: string; token_hash: string }>("select phone, token_hash from chat_threads");
    expect(row.phone).toBe("081234567890");
    expect(row.token_hash).not.toContain(t.token);
  });

  it("kirim, admin melihat belum dibaca, membalas; pembeli menerima balasan", async () => {
    const { token } = await startThread(db, { name: "Sari", phone: "081234567890" }, "reglow");
    const m1 = await customerSend(db, token, { text: "Halo, serum ini cocok untuk kulit berminyak?", product: "serum" });
    expect(m1).toMatchObject({ from: "customer", text: "Halo, serum ini cocok untuk kulit berminyak?", product: { slug: "serum", name: "Serum Glow" } });

    const list = await adminThreads(db);
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ name: "Sari", phone: "081234567890", unread: 1, last_text: "Halo, serum ini cocok untuk kulit berminyak?", site: "reglow" });

    const seen = await adminMessages(db, list[0].id, 0);
    expect(seen.map((m) => m.from)).toEqual(["customer"]);
    expect((await adminThreads(db))[0].unread).toBe(0);

    await adminReply(db, list[0].id, "Cocok kak 😊", "cs@reglow.id");
    const got = await customerMessages(db, token, m1.id);
    expect(got.messages.map((m) => [m.from, m.text])).toEqual([["admin", "Cocok kak 😊"]]);
    expect(got.name).toBe("Sari");
  });

  it("token salah ditolak; pesan kosong / terlalu panjang ditolak; produk tak dikenal diabaikan", async () => {
    await expect(customerMessages(db, "palsu", 0)).rejects.toThrow(/Sesi chat/);
    const { token } = await startThread(db, { name: "Sari", phone: "081234567890" }, "reglow");
    await expect(customerSend(db, token, { text: "   " })).rejects.toThrow(/kosong/);
    await expect(customerSend(db, token, { text: "x".repeat(1001) })).rejects.toThrow(/terlalu panjang/);
    const m = await customerSend(db, token, { text: "hai", product: "tidak-ada" });
    expect(m.product).toBeNull();
  });

  it("tabel dibuat otomatis bila migrasi belum dijalankan", async () => {
    await db.query("drop table chat_messages");
    await db.query("drop table chat_threads");
    await ensureChatTables(db, true);
    const { token } = await startThread(db, { name: "Sari", phone: "081234567890" }, "reglow");
    expect((await customerSend(db, token, { text: "hai" })).text).toBe("hai");
  });
});

describe("HTTP chat", () => {
  const ctx = () => ({ db, site: "reglow" });
  const post = (b: unknown, ip = "1.1.1.1") => new Request("https://x/api/chat", { method: "POST", body: JSON.stringify(b), headers: { "x-forwarded-for": ip } });
  it("start -> send -> messages, tidak di-cache", async () => {
    const s = await chatStart(post({ name: "Sari", phone: "081234567890" }), ctx());
    expect(s.status).toBe(200);
    const { token } = await s.json();
    expect((await chatSend(post({ token, text: "halo" }), ctx())).status).toBe(200);
    const r = await chatMessages(new Request(`https://x/api/chat/messages?token=${token}&after=0`), ctx());
    expect(r.headers.get("cache-control")).toBe("no-store");
    expect((await r.json()).messages).toHaveLength(1);
    expect((await chatMessages(new Request("https://x/api/chat/messages?token=salah"), ctx())).status).toBe(404);
    expect((await chatStart(post({ name: "", phone: "" }), ctx())).status).toBe(400);
  });
  it("spam dibatasi per IP", async () => {
    const s = await chatStart(post({ name: "Sari", phone: "081234567890" }), ctx());
    const { token } = await s.json();
    let last = 200;
    for (let i = 0; i < 31; i++) last = (await chatSend(post({ token, text: `p${i}` }), ctx())).status;
    expect(last).toBe(429);
  });
});

describe("akses admin", () => {
  it("menu Chat untuk superadmin, supervisor, dan CS", () => {
    expect(permForPath("/admin/chat")).toBe("chat");
    expect(can("cs", "chat")).toBe(true);
    expect(can("supervisor", "chat")).toBe(true);
    expect(can("superadmin", "chat")).toBe(true);
  });
});

describe("chat per toko", () => {
  it("admin hanya melihat & membalas percakapan tokonya", async () => {
    await startThread(db, { name: "Sari", phone: "081234567890" }, "reglow");
    await startThread(db, { name: "Rina", phone: "081299999999" }, "mybeautyspace");
    expect((await adminThreads(db, 100, "reglow")).map((t) => t.name)).toEqual(["Sari"]);
    const [rina] = await adminThreads(db, 100, "mybeautyspace");
    expect(rina.name).toBe("Rina");
    await expect(adminReply(db, rina.id, "halo", "a@b.c", "reglow")).rejects.toThrow(/tidak ditemukan/);
    expect(await adminMessages(db, rina.id, 0, "reglow")).toEqual([]);
  });
});
