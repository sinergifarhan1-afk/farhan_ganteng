import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, test } from "vitest";
import { TRIGGER_KEYS } from "@/lib/push/rules";
import { eventRuleError, eventRuleText, RULE_EVENTS, type EventRule } from "@/lib/track/event-rule";
import { isInternal, type EventName } from "@/lib/track/events";

/** Skrip browser yang sama dengan yang dipakai toko, dijalankan dengan window tiruan. */
interface Rule { id: number; version: string; priority: number; trigger: string; trigger_value: number; pages: string[]; device: string; visitor: string; cart: string; frequency: string; freq_days: number; stop_on_click: boolean; event: EventRule | null }
interface Engine {
  route(h: string, c: number): void; event(n: string, p: object, c: number, at?: number): void; setRules(r: Rule[]): void; again(r: Rule, c: number, now: number): Rule | null; has(r: Rule): boolean; cart(s: string[], at: number, co: number): void; active(c: number): void;
  scrolled(p: number): void; exit(): void; pick(c: number, now: number): Rule | null; valid(r: Rule): boolean; shown(r: Rule, now: number): void; clicked(r: Rule): void; closed(c: number): void;
}
interface Ctx { device: string; returning: boolean; session: { shown: number[]; viewed: string[]; events: [string, string, number][]; added?: boolean }; log: Record<string, { v: string; at: number; clicked: boolean }> }
const win = {} as { RGPopupRules: { create(r: Rule[], c: Ctx): Engine; pageOf(h: string): { page: string; slug: string } } };
for (const f of ["event-rule", "popup-rules"]) new Function("window", readFileSync(`public/store/${f}.js`, "utf8"))(win);

const NOW = Date.parse("2026-12-25T10:00:00+07:00"), DAY = 86400e3, S = 1000;
const rule = (x: Partial<Rule> = {}): Rule => ({ id: 1, version: "a", priority: 0, trigger: "delay", trigger_value: 0, pages: [], device: "all", visitor: "all", cart: "all", frequency: "session", freq_days: 1, stop_on_click: true, event: null, ...x });
let ctx: Ctx;
const make = (...r: Rule[]) => win.RGPopupRules.create(r, ctx);
beforeEach(() => { ctx = { device: "phone", returning: false, session: { shown: [], viewed: [], events: [] }, log: {} }; });

test("jenis halaman; kuis dan scan tidak pernah diberi pop-up", () => {
  const p = (h: string) => win.RGPopupRules.pageOf(h).page;
  expect([p(""), p("#/"), p("#/produk?sort=terlaris"), p("#/kategori/serum"), p("#/p/a-b"), p("#/keranjang"), p("#/cari/sabun%20muka"), p("#/kuis/hasil"), p("#/scan"), p("#/%")]).toEqual(["home", "home", "catalog", "catalog", "product", "cart", "search", "", "", "home"]);
  const e = make(rule());
  e.route("#/kuis", 0);
  expect(e.pick(99 * S, NOW)).toBeNull();
});

describe("aturan dibaca ulang tepat sebelum tampil", () => {
  test("memakai aturan baru: jeda diperpanjang, halaman dibatasi, dihapus, isi diganti", () => {
    const old = rule({ trigger_value: 13 });
    const e = make(old);
    e.route("#/", 0);
    expect(e.pick(13 * S, NOW)?.id).toBe(1);
    const after = (...r: Rule[]) => { e.setRules(r); return e.again(old, 13 * S, NOW); };
    expect(after(old)).toEqual(old);
    expect(after({ ...old, trigger_value: 600 })).toBeNull();
    expect(after({ ...old, pages: ["cart"] })).toBeNull();
    expect(after()).toBeNull();
    expect(after({ ...old, version: "b" })?.version).toBe("b");
  });

  test("niat keluar tetap berlaku setelah dibaca ulang", () => {
    ctx.device = "desktop";
    const r = rule({ trigger: "exit" });
    const e = make(r);
    e.route("#/", 0); e.exit();
    expect(e.pick(1, NOW)?.id).toBe(1);
    expect(e.again(r, 2, NOW)?.id).toBe(1);
    e.setRules([{ ...r, device: "phone" }]);
    expect(e.again(r, 2, NOW)).toBeNull();
  });
});

describe("pemicu", () => {
  test("setelah N detik", () => {
    const e = make(rule({ trigger_value: 5 }));
    e.route("#/", 0);
    expect(e.pick(4999, NOW)).toBeNull();
    expect(e.pick(5000, NOW)?.id).toBe(1);
  });

  test("halaman produk 30 detik; batal bila ditambah ke keranjang di detik 20; dihitung ulang per produk", () => {
    const r = rule({ trigger: "product_idle", trigger_value: 30 });
    const e = make(r);
    e.route("#/", 0);
    expect(e.pick(60 * S, NOW)).toBeNull();
    e.route("#/p/serum", 60 * S);
    expect(e.pick(89 * S, NOW)).toBeNull();
    e.route("#/p/serum/ulasan", 85 * S);
    expect(e.pick(90 * S, NOW)?.id).toBe(1);
    expect(e.valid(r)).toBe(true);
    e.route("#/p/toner", 100 * S);
    e.event("AddToCart", { _slug: "toner" }, 120 * S);
    expect(e.valid(r)).toBe(false);
    expect(e.pick(131 * S, NOW)).toBeNull();
    e.route("#/p/sabun", 140 * S);
    expect(e.pick(170 * S, NOW)?.id).toBe(1);
    e.cart(["sabun"], NOW, 0);
    expect(e.pick(170 * S, NOW)).toBeNull();
  });

  test("gulir dihitung per halaman", () => {
    const e = make(rule({ trigger: "scroll", trigger_value: 50 }));
    e.route("#/", 0); e.scrolled(49);
    expect(e.pick(1, NOW)).toBeNull();
    e.scrolled(60); e.scrolled(10);
    expect(e.pick(2, NOW)?.id).toBe(1);
    e.route("#/produk", 3);
    expect(e.pick(4, NOW)).toBeNull();
  });

  test("diam N detik batal saat ada gerakan", () => {
    const e = make(rule({ trigger: "idle", trigger_value: 10 }));
    e.route("#/", 0); e.active(8 * S);
    expect(e.pick(12 * S, NOW)).toBeNull();
    expect(e.pick(18 * S, NOW)?.id).toBe(1);
  });

  test("hendak keluar hanya desktop dan hanya saat itu juga", () => {
    const r = rule({ trigger: "exit" });
    let e = make(r);
    e.route("#/", 0); e.exit();
    expect(e.pick(1, NOW)).toBeNull();
    ctx.device = "desktop"; e = make(r);
    e.route("#/", 0);
    expect(e.pick(1, NOW)).toBeNull();
    e.exit();
    expect(e.pick(2, NOW)?.id).toBe(1);
    expect(e.pick(3, NOW)).toBeNull();
  });

  test("melihat N produk berbeda, batal setelah tambah ke keranjang", () => {
    const e = make(rule({ trigger: "views", trigger_value: 2 }));
    e.route("#/p/a", 0);
    e.event("ViewContent", { _slug: "a" }, 0); e.event("ViewContent", { _slug: "a" }, 1);
    expect(e.pick(2, NOW)).toBeNull();
    e.event("ViewContent", { _slug: "b" }, 3);
    expect(e.pick(4, NOW)?.id).toBe(1);
    e.event("AddToCart", {}, 5);
    expect(e.pick(6, NOW)).toBeNull();
  });

  test("tepat setelah tambah ke keranjang", () => {
    const e = make(rule({ trigger: "added" }));
    e.route("#/p/a", 0);
    expect(e.pick(9 * S, NOW)).toBeNull();
    e.event("AddToCart", {}, 10 * S);
    expect(e.pick(12 * S, NOW)?.id).toBe(1);
    expect(e.pick(40 * S, NOW)).toBeNull();
  });

  test("keranjang berisi tapi belum checkout; batal bila sudah ke checkout atau dikosongkan", () => {
    const e = make(rule({ trigger: "cart", trigger_value: 10 }));
    e.route("#/", 0);
    e.cart(["a"], NOW - 9 * 60e3, 0);
    expect(e.pick(0, NOW)).toBeNull();
    e.cart(["a"], NOW - 10 * 60e3, NOW - 20 * 60e3);
    expect(e.pick(0, NOW)?.id).toBe(1);
    e.cart(["a"], NOW - 10 * 60e3, NOW - 60e3);
    expect(e.pick(0, NOW)).toBeNull();
    e.cart([], 0, 0);
    expect(e.pick(0, NOW)).toBeNull();
  });

  test("pencarian tanpa hasil", () => {
    const e = make(rule({ trigger: "search_empty" }));
    e.route("#/cari/xyz", 0); e.event("Search", { search_string: "xyz", content_ids: [] }, 0);
    expect(e.pick(1 * S, NOW)?.id).toBe(1);
    e.route("#/cari/serum", 2 * S); e.event("Search", { search_string: "serum", content_ids: ["1"] }, 2 * S);
    expect(e.pick(4 * S, NOW)).toBeNull();
  });

  test("setiap pilihan di admin dikenal penentu, dan pemicu asing tidak pernah tampil", () => {
    const src = readFileSync("public/store/popup-rules.js", "utf8");
    for (const k of TRIGGER_KEYS) expect(src).toContain(`case '${k}':`);
    const e = make(rule({ trigger: "lain" }));
    e.route("#/", 0);
    expect(e.pick(1e9, NOW)).toBeNull();
  });
});

test("syarat halaman, perangkat, pengunjung, dan keranjang", () => {
  const ok = (x: Partial<Rule>, set: (e: Engine) => void = () => {}) => { const e = make(rule(x)); e.route("#/produk", 0); set(e); return !!e.pick(0, NOW); };
  expect(ok({ pages: ["catalog", "home"] })).toBe(true);
  expect(ok({ pages: ["product"] })).toBe(false);
  expect(ok({ device: "phone" })).toBe(true);
  expect(ok({ device: "desktop" })).toBe(false);
  expect(ok({ visitor: "new" })).toBe(true);
  expect(ok({ visitor: "returning" })).toBe(false);
  ctx.returning = true;
  expect(ok({ visitor: "new" })).toBe(false);
  expect(ok({ visitor: "returning" })).toBe(true);
  expect(ok({ cart: "empty" })).toBe(true);
  expect(ok({ cart: "filled" })).toBe(false);
  expect(ok({ cart: "filled" }, (e) => e.cart(["a"], NOW, 0))).toBe(true);
  expect(ok({ cart: "empty" }, (e) => e.cart(["a"], NOW, 0))).toBe(false);
});

test("satu pop-up sekali waktu: prioritas terbesar dulu, lalu jeda", () => {
  const a = rule({ id: 1 }), b = rule({ id: 2, priority: 9 });
  const e = make(a, b);
  e.route("#/", 0);
  expect(e.pick(0, NOW)?.id).toBe(2);
  e.shown(b, NOW); e.closed(1 * S);
  expect(e.pick(20 * S, NOW)).toBeNull();
  expect(e.pick(21 * S, NOW)?.id).toBe(1);
});

test("frekuensi: per kunjungan, tiap N hari, berhenti setelah diklik, ulang bila isi berubah", () => {
  const can = (r: Rule, now: number) => { ctx.session = { shown: [], viewed: [], events: [] }; const e = make(r); e.route("#/", 0); return e.pick(0, now); };
  const s = rule(), d = rule({ id: 2, frequency: "days", freq_days: 3 });
  let e = make(s, d); e.route("#/", 0);
  e.shown(s, NOW); e.shown(d, NOW);
  expect(e.pick(0, NOW)).toBeNull();
  e = make(s, d); e.route("#/", 0);
  expect(e.pick(0, NOW + 9 * DAY)).toBeNull(); // muat ulang halaman di kunjungan yang sama
  expect(can(s, NOW + 60e3)?.id).toBe(1);
  expect(can(d, NOW + 3 * DAY - 1)).toBeNull();
  expect(can(d, NOW + 3 * DAY)?.id).toBe(2);
  e.clicked(s); e.clicked(d);
  expect(can(s, NOW + 99 * DAY)).toBeNull();
  expect(can({ ...s, stop_on_click: false }, NOW + 60e3)?.id).toBe(1);
  expect(can({ ...s, version: "b" }, NOW + 60e3)?.id).toBe(1);
});

describe("pemicu event", () => {
  const ev = (x: Partial<EventRule> = {}): EventRule => ({ event: "ViewContent", count: 1, not: "AddToCart", wait: 30, product: "", ...x });
  const on = (x: Partial<EventRule> = {}) => rule({ trigger: "event", event: ev(x) });
  const start = (r: Rule) => { const e = make(r); e.route("#/p/serum", 0); return e; };
  const view = (e: Engine, at: number, slug = "serum") => e.event("ViewContent", { _slug: slug }, 0, NOW + at);

  test("menunggu setelah event, dan lama tunggu 0 berarti langsung", () => {
    let e = start(on());
    expect(e.pick(0, NOW + 99 * S)).toBeNull();
    view(e, 0);
    expect(e.pick(0, NOW + 30 * S - 1)).toBeNull();
    expect(e.pick(0, NOW + 30 * S)?.id).toBe(1);
    e = start(on({ wait: 0 })); view(e, 0);
    expect(e.pick(0, NOW)?.id).toBe(1);
  });

  test("jumlah kejadian: tunggu dihitung dari kejadian ke-N", () => {
    const e = start(on({ count: 3 }));
    view(e, 0); view(e, 10 * S);
    expect(e.pick(0, NOW + 99 * S)).toBeNull();
    view(e, 100 * S); view(e, 120 * S);
    expect(e.pick(0, NOW + 129 * S)).toBeNull();
    expect(e.pick(0, NOW + 130 * S)?.id).toBe(1);
  });

  test("event pembatal sesudahnya membatalkan, menutup yang tampil, dan hitungan mulai lagi", () => {
    const r = on(), e = start(r);
    view(e, 0);
    expect(e.valid(r)).toBe(true);
    e.event("AddToCart", { _slug: "lain" }, 0, NOW + 20 * S);
    expect(e.valid(r)).toBe(false);
    expect(e.pick(0, NOW + 60 * S)).toBeNull();
    view(e, 70 * S);
    expect(e.pick(0, NOW + 99 * S)).toBeNull();
    expect(e.pick(0, NOW + 100 * S)?.id).toBe(1);
  });

  test("event pembatal sebelum event pemicu tidak berpengaruh", () => {
    const e = start(on());
    e.event("AddToCart", {}, 0, NOW - 5 * S); view(e, 0);
    expect(e.pick(0, NOW + 30 * S)?.id).toBe(1);
  });

  test("tetap berjalan saat pindah halaman dan setelah muat ulang; syarat halaman dicek saat tampil", () => {
    const r = { ...on(), pages: ["product"] };
    let e = start(r);
    view(e, 0); e.route("#/keranjang", 5 * S);
    expect(e.pick(40 * S, NOW + 40 * S)).toBeNull();
    e = make(r); e.route("#/p/toner", 0);
    expect(e.pick(0, NOW + 41 * S)?.id).toBe(1);
  });

  test("event yang terjadi sebelum skrip pop-up siap memakai jam aslinya", () => {
    const e = start(on());
    view(e, -31 * S);
    expect(e.pick(0, NOW)?.id).toBe(1);
    expect(readFileSync("public/store/toko.js", "utf8")).toContain("[event, params || {}, Date.now()]");
  });

  test("saringan satu produk", () => {
    const e = start(on({ product: "serum" }));
    view(e, 0, "toner");
    expect(e.pick(0, NOW + 60 * S)).toBeNull();
    view(e, 60 * S);
    expect(e.pick(0, NOW + 90 * S)?.id).toBe(1);
  });

  test("pilihan event: hanya yang dikirim toko, tidak ada event pop-up (tanpa putaran), dan isian dicek", () => {
    const toko = readFileSync("public/store/toko.js", "utf8"), popup = readFileSync("public/store/popup.js", "utf8");
    for (const e of RULE_EVENTS) { expect(toko).toContain(`'${e}'`); expect(isInternal(e as EventName)).toBe(false); }
    expect(popup).not.toMatch(/dispatchEvent\(new CustomEvent\('rgt-track|rgtEvents\W+push/);
    expect(eventRuleError(ev())).toBeNull();
    expect(eventRuleError(ev({ not: "", product: "serum-1" }))).toBeNull();
    for (const bad of [{ event: "PopupShown" }, { event: "Purchase" }, { not: "PopupClosed" }, { not: "ViewContent" }, { count: 0 }, { count: 21 }, { count: 1.5 }, { wait: -1 }, { wait: 3601 }, { event: "ViewCart", product: "serum" }, { product: "a b" }]) expect(eventRuleError(ev(bad))).toBeTruthy();
    expect(eventRuleText(ev())).toBe('30 detik setelah "Lihat produk" terjadi 1 kali, selama "Tambah ke keranjang" belum terjadi sesudahnya');
    expect(eventRuleText(ev({ wait: 0, not: "", product: "x" }), "Serum")).toBe('Langsung setelah "Lihat produk" untuk Serum terjadi 1 kali');
  });
});

test("daftar aturan bisa diganti saat halaman terbuka: yang dimatikan tidak lagi dipilih", () => {
  const a = rule({ id: 1 }), b = rule({ id: 2, priority: 9 }), e = make(a, b);
  e.route("#/", 0);
  e.setRules([a]);
  expect([e.has(a), e.has(b), e.has({ ...a, version: "b" })]).toEqual([true, false, false]);
  expect(e.pick(0, NOW)?.id).toBe(1);
  e.setRules([]);
  expect(e.pick(0, NOW)).toBeNull();
});
