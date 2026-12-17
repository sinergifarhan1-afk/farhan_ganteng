import { describe, expect, it } from "vitest";
import { recommendProducts } from "@/lib/store/recos";

const p = (o: Record<string, unknown>) => ({ slug: "a", name: "A", price: 100000, original: 0, flash_price: 0, sold: 0, rating: 5, stock: null, images: ["/a.jpg"], badges: [], variants: [], ...o });

describe("recommendProducts (Kamu Mungkin Juga Suka)", () => {
  it("mengurutkan terlaris, melewati stok habis & tanpa harga, membatasi jumlah", () => {
    const out = recommendProducts({ products: [
      p({ slug: "b", sold: 5 }), p({ slug: "c", sold: 50 }), p({ slug: "habis", sold: 999, stock: 0 }),
      p({ slug: "nol", sold: 800, price: 0 }), p({ slug: "d", sold: 20 }),
    ] }, 2);
    expect(out.map((x) => x.slug)).toEqual(["c", "d"]);
  });

  it("memakai harga varian pertama, harga flash sale, dan harga coret yang lebih tinggi", () => {
    const [v, f] = recommendProducts({ products: [
      p({ slug: "v", sold: 9, price: 90000, original: 120000, variants: [{ price: 80000, original: 100000 }] }),
      p({ slug: "f", sold: 8, price: 90000, original: 0, flash_price: 70000 }),
    ] });
    expect(v).toMatchObject({ slug: "v", price: 80000, strike: 100000, image: "/a.jpg", url: "/#/p/v" });
    expect(f).toMatchObject({ price: 70000, strike: 90000 });
  });

  it("tanda Mall dari badge", () => {
    const [x] = recommendProducts({ products: [p({ badges: ["Mall"] })] });
    expect(x.mall).toBe(true);
  });
});
