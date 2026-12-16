import { describe, it, expect } from "vitest";
import { faviconTarget } from "@/lib/store/favicon";

const media = (p: string) => `https://cdn.test/${p}`;

describe("faviconTarget", () => {
  it("memakai URL logo apa adanya bila sudah URL penuh", () => {
    expect(faviconTarget("https://x.com/logo.png", media)).toBe("https://x.com/logo.png");
  });
  it("mengubah path storage jadi URL publik", () => {
    expect(faviconTarget("/settings/logo.png", media)).toBe("https://cdn.test/settings/logo.png");
  });
  it("null bila logo kosong atau bukan teks", () => {
    expect(faviconTarget("", media)).toBeNull();
    expect(faviconTarget(undefined, media)).toBeNull();
  });
});
