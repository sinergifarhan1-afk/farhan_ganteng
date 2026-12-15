import { expect, test } from "vitest";
import { plain } from "@/lib/text";

test("plain mendekode entitas HTML", () => {
  expect(plain("Serum &#038; Toner &amp; Krim &#8217;s")).toBe("Serum & Toner & Krim ’s");
  expect(plain(null)).toBe("");
});
