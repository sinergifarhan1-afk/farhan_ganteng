import { expect, test } from "vitest";
import { pixelSnippet } from "@/lib/meta/snippet";

test("kode dasar Pixel + init tiap ID + PageView; ID hanya angka", () => {
  const s = pixelSnippet(["1304364997462204", "12a3\"</script>"]);
  expect(s).toContain("https://connect.facebook.net/en_US/fbevents.js");
  expect(s).toContain("fbq('init','1304364997462204');");
  expect(s).toContain("fbq('init','123');");
  expect(s).toContain("fbq('track','PageView');");
  expect(s).not.toContain("</script>");
  expect(pixelSnippet([])).toBe("");
});
