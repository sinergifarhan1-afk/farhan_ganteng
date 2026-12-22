import { describe, expect, it } from "vitest";
import { adSource } from "@/lib/checkout/ad-source";

describe("adSource", () => {
  it("membaca campaign, ad set, dan ad dari UTM iklan Meta", () => {
    expect(adSource({ utm_source: "ig", utm_medium: "paid", utm_campaign: "52747553318930", utm_term: "52747553361930", utm_content: "52747553514330" }))
      .toEqual({ platform: "Instagram", campaign: "52747553318930", adset: "52747553361930", ad: "52747553514330" });
  });

  it("memakai nama bila link iklan mengirim nama", () => {
    expect(adSource({ utm_source: "fb", utm_campaign: "KGS Desember", utm_term: "Wanita 25-34", utm_content: "Video Testimoni 1" }))
      .toEqual({ platform: "Facebook", campaign: "KGS Desember", adset: "Wanita 25-34", ad: "Video Testimoni 1" });
  });

  it("mengenali TikTok dari ttclid walau utm_source kosong", () => {
    expect(adSource({ ttclid: "abc", utm_campaign: "C1" })?.platform).toBe("TikTok");
  });

  it("null bila order tidak punya data iklan", () => {
    expect(adSource({})).toBeNull();
    expect(adSource({ page: "/" })).toBeNull();
    expect(adSource(null)).toBeNull();
  });

  it("mengisi '-' untuk level yang kosong", () => {
    expect(adSource({ utm_source: "facebook", utm_campaign: "C1" })).toEqual({ platform: "Facebook", campaign: "C1", adset: "-", ad: "-" });
  });
});
