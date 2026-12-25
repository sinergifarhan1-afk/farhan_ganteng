import { expect, it } from "vitest";
import { BLANK, DEFAULTS, insertAfter, removeNode, summary } from "@/lib/journey/edit";
import { UNPAID_TEMPLATE, validate, type NodeType } from "@/lib/journey/graph";

const TYPES = Object.keys(DEFAULTS) as Exclude<NodeType, "entry">[];
it("kanvas kosong sudah sah", () => expect(validate(BLANK).problems).toEqual([]));
it.each(TYPES)("menyisipkan %s tidak menimpa langkah lain dan tidak memutus jalur", (type) => {
  const d = insertAfter(UNPAID_TEMPLATE, "tunggu1", "next", type, "baru");
  expect(d.edges).toContainEqual({ from: "tunggu1", out: "next", to: "baru" });
  if (type !== "end") expect(d.edges.filter((e) => e.from === "baru" && e.to === "popup1")).toHaveLength(1);
  expect(new Set(d.nodes.map((n) => `${n.x}:${n.y}`)).size).toBe(d.nodes.length);
  expect(summary(d.nodes.at(-1)!)).toBeTruthy();
});
it("hapus menyambung ulang; Mulai tidak bisa dihapus", () => {
  const d = removeNode(UNPAID_TEMPLATE, "popup1");
  expect(d.edges).toContainEqual({ from: "tunggu1", out: "next", to: "tunggu2" });
  expect(validate(d).problems).toEqual([]);
  expect(removeNode(UNPAID_TEMPLATE, "mulai")).toBe(UNPAID_TEMPLATE);
});
