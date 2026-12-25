import { expect, test } from "vitest";
import { mediaUrl, mediaWidth, originUrl, safeMediaPath } from "@/lib/store/media";

test("mediaUrl lewat /media milik situs sendiri (CDN Vercel), bukan langsung ke Supabase", () => {
  expect(mediaUrl("products/7/a b.jpg")).toBe("/media/products/7/a%20b.jpg");
});

test("gambar statis situs (/covers/...) dan URL penuh dipakai apa adanya", () => {
  expect(mediaUrl("/covers/duo-kgs.jpg")).toBe("/covers/duo-kgs.jpg");
  expect(mediaUrl("https://cdn.test/a.jpg")).toBe("https://cdn.test/a.jpg");
});

test("hanya folder media toko yang boleh, tanpa ../", () => {
  expect(safeMediaPath(["products", "7", "abc.jpg"])).toBe("products/7/abc.jpg");
  expect(safeMediaPath(["banners", "x.png"])).toBe("banners/x.png");
  expect(safeMediaPath(["..", "secret"])).toBeNull();
  expect(safeMediaPath(["products", "..", "x"])).toBeNull();
  expect(safeMediaPath(["lain", "x.jpg"])).toBeNull();
  expect(safeMediaPath([])).toBeNull();
  expect(safeMediaPath(["popup", "x.jpg"])).toBeNull();
  expect(safeMediaPath(["popup", "x.jpg"], true)).toBe("popup/x.jpg");
});

test("lebar gambar dibatasi ke ukuran yang disediakan", () => {
  expect(mediaWidth(null)).toBe(720);
  expect(mediaWidth("300")).toBe(360);
  expect(mediaWidth("5000")).toBe(1080);
  expect(mediaWidth("abc")).toBe(720);
});

test("originUrl menunjuk file asli di Supabase", () => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://x.supabase.co/";
  expect(originUrl("products/7/a b.jpg")).toBe("https://x.supabase.co/storage/v1/object/public/public-media/products/7/a%20b.jpg");
});
