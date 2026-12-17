import { describe, expect, it } from "vitest";
import { groupRates, type Rate } from "@/lib/checkout/pricing";

const r = (courier: string, service: string, cost: number, etd = "1-2"): Rate => ({
  key: `${courier}_${service}`.toLowerCase(), courier: courier.toLowerCase(), courier_name: courier, service, service_name: service, cost, etd,
});

describe("opsi pengiriman: Reguler, Hemat, Next Day", () => {
  it("satu tarif termurah per opsi, urutan Reguler → Hemat → Next Day", () => {
    const out = groupRates([r("JNE", "YES", 44000), r("JNE", "REG", 20000), r("JNT", "EZ", 16000), r("JNE", "OKE", 14000, "3-5"), r("JNE", "JTR", 60000, "4-7")]);
    expect(out.map((x) => [x.group, x.group_label, x.key, x.cost])).toEqual([
      ["reguler", "Reguler", "jnt_ez", 16000],
      ["hemat", "Hemat", "jne_oke", 14000],
      ["nextday", "Next Day", "jne_yes", 44000],
    ]);
  });

  it("dalam kota: CTC = Reguler, CTCYES = Next Day, same day (SPS/CTCSPS) tidak ditampilkan", () => {
    const out = groupRates([r("JNT", "EZ", 9000), r("JNE", "CTC", 10000), r("JNE", "CTCYES", 18000), r("JNE", "CTCSPS", 25000), r("JNE", "SPS", 30000)]);
    expect(out.map((x) => [x.group, x.key])).toEqual([["reguler", "jnt_ez"], ["nextday", "jne_ctcyes"]]);
  });

  it("Hemat hanya tampil bila lebih murah dari Reguler", () => {
    const out = groupRates([r("JNE", "REG", 20000), r("JNE", "JTR", 45000, "4-7")]);
    expect(out.map((x) => x.group)).toEqual(["reguler"]);
  });

  it("kargo JTR>130 / JTR>200 masuk Hemat, bukan Reguler", () => {
    const out = groupRates([r("JNE", "REG", 20000), r("JNE", "JTR>130", 9000, "4-7")]);
    expect(out.map((x) => [x.group, x.service])).toEqual([["reguler", "REG"], ["hemat", "JTR>130"]]);
    expect(groupRates([r("JNE", "JTR>200", 5000), r("JNT", "EZ", 9000)])[0].service).toBe("EZ");
  });

  it("layanan tak dikenal masuk Reguler; tanpa Reguler, Hemat tetap tampil", () => {
    expect(groupRates([r("JNT", "XYZ", 12000)]).map((x) => [x.group, x.key])).toEqual([["reguler", "jnt_xyz"]]);
    expect(groupRates([r("JNE", "JTR", 30000, "4-7"), r("JNE", "YES", 50000)]).map((x) => x.group)).toEqual(["hemat", "nextday"]);
  });
});
