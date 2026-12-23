import { beforeEach, describe, expect, it } from "vitest";
import type { Db } from "@/lib/db/sql";
import { createTestDb } from "../db/harness";
import { adminFeed, beat, blockAuthor, clearChat, deleteComment, feed, hostReply, moderate, postComment, type ChatDeps } from "@/lib/live/chat";

let db: Db;
let t: Date;
let session: string;
beforeEach(async () => { ({ db } = await createTestDb()); t = new Date("2026-12-16T10:00:00Z"); session = "vid00000001"; });

const deps = (over: Partial<ChatDeps> = {}): ChatDeps => ({
  db, now: () => t, settings: { live_chat: "web", chat_badwords: "promo murah", store_name: "Reglow Official Store" },
  session: async () => session, pinned: async () => "serum", ...over,
});
const later = (s: number) => { t = new Date(t.getTime() + s * 1000); };
const post = (name: string, text: string, who = "w1", website = "") => postComment(deps(), { name, text, website }, who);

describe("moderasi", () => {
  it("aturan plugin", () => {
    expect(moderate(" A ", "hai", "")).toEqual({ error: "Isi nama dan komentar dulu.", status: 400 });
    expect(moderate("Sari", "cek www.toko.com", "")).toMatchObject({ error: "Komentar tidak boleh berisi link." });
    expect(moderate("Sari", "wa aku 0812 3456 7890", "")).toMatchObject({ error: "Demi keamananmu, jangan tulis nomor HP di komentar." });
    expect(moderate("Sari", "dasar goblok", "")).toMatchObject({ error: "Komentar mengandung kata yang tidak diizinkan." });
    expect(moderate("Sari", "ada promo murah", "promo murah\nlain")).toMatchObject({ error: "Komentar mengandung kata yang tidak diizinkan." });
    expect(moderate("Admin Reglow", "<b>halo</b>   kak", "")).toEqual({ name: "Penonton", text: "halo kak" });
    expect(moderate("Sari", "x".repeat(300), "")).toMatchObject({ text: "x".repeat(150) });
  });
});

describe("komentar", () => {
  it("kirim, jeda 4 detik, lalu tampil di feed", async () => {
    expect((await post("Sari", "Halo kak")).status).toBe(200);
    const r = await post("Sari", "Lagi");
    expect([r.status, r.body.message]).toEqual([429, "Tunggu sebentar sebelum mengirim lagi."]);
    later(5);
    expect((await post("Sari", "Lagi")).status).toBe(200);
    const f = await feed(deps());
    expect(f.m.map((m) => [m.n, m.x, m.h])).toEqual([["Sari", "Halo kak", 0], ["Sari", "Lagi", 0]]);
    expect(f.pinned).toBe("serum");
  });

  it("honeypot diam-diam sukses tanpa menyimpan; komentar ditutup = 403", async () => {
    expect((await post("Bot", "spam", "w9", "http://x")).body).toEqual({ ok: true });
    expect((await feed(deps())).m).toEqual([]);
    const off = await postComment(deps({ settings: { live_chat: "youtube", chat_badwords: "", store_name: "" } }), { name: "Sari", text: "hai" }, "w1");
    expect([off.status, off.body.message]).toEqual([403, "Komentar sedang ditutup."]);
  });

  it("sesi baru (video berganti) mengosongkan chat; hanya 80 terakhir", async () => {
    for (let i = 0; i < 85; i++) { await post("Sari", `k${i}`, `w${i}`); }
    let f = await feed(deps());
    expect(f.m.length).toBe(80);
    expect(f.m[0].x).toBe("k5");
    session = "vid00000002";
    await post("Budi", "baru", "wx");
    f = await feed(deps());
    expect(f.m.map((m) => m.x)).toEqual(["baru"]);
  });

  it("blokir: hapus semua komentarnya, tidak bisa kirim lagi walau ganti nama", async () => {
    await post("Spammer", "satu", "bad");
    later(5);
    await post("Spammer", "dua", "bad");
    await post("Sari", "aman", "good");
    const id = (await feed(deps())).m[0].id;
    await blockAuthor(deps(), id);
    expect((await feed(deps())).m.map((m) => m.x)).toEqual(["aman"]);
    later(5);
    const r = await post("Nama Lain", "tiga", "bad");
    expect([r.status, r.body.message]).toEqual([403, "Kamu tidak bisa berkomentar di live ini."]);
  });

  it("host membalas, hapus, kosongkan; tampilan admin", async () => {
    await post("Sari", "halo", "w1");
    await hostReply(deps(), "Halo Sari!");
    let a = await adminFeed(deps());
    expect(a.messages.map((m) => [m.name, m.text, m.host, m.time])).toEqual([["Reglow", "Halo Sari!", true, "17:00"], ["Sari", "halo", false, "17:00"]]);
    expect((await feed(deps())).m[1].h).toBe(1);
    await deleteComment(deps(), a.messages[1].id);
    expect((await feed(deps())).m.map((m) => m.x)).toEqual(["Halo Sari!"]);
    await clearChat(deps());
    a = await adminFeed(deps());
    expect(a.messages).toEqual([]);
  });
});

describe("penonton", () => {
  it("dihitung 90 detik terakhir, id pendek ditolak", async () => {
    expect(await beat(deps(), "abc")).toEqual({ ok: false });
    expect(await beat(deps(), "viewer0001")).toEqual({ ok: true, v: 1 });
    expect(await beat(deps(), "viewer0002")).toEqual({ ok: true, v: 2 });
    later(60);
    expect(await beat(deps(), "viewer0002")).toEqual({ ok: true, v: 2 });
    later(40);
    expect((await feed(deps())).v).toBe(1);
  });
});

describe("live per toko", () => {
  it("komentar, penonton, dan sesi tiap toko tidak saling menghapus", async () => {
    const a = deps({ store: "reglow" });
    const b = deps({ store: "mybeautyspace", session: async () => "vid-mbs" });
    await postComment(a, { name: "Sari", text: "Halo reglow" }, "w1");
    await postComment(b, { name: "Rina", text: "Halo mbs" }, "w2");
    expect((await feed(a)).m.map((m) => m.x)).toEqual(["Halo reglow"]);
    expect((await feed(b)).m.map((m) => m.x)).toEqual(["Halo mbs"]);
    await beat(a, "viewer0001");
    expect((await feed(b)).v).toBe(0);
    await clearChat(b);
    expect((await feed(a)).m).toHaveLength(1);
  });
});
