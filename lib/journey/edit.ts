/** Operasi murni untuk kanvas: menambah, menghapus, dan merangkum langkah. */
import { CONDITIONS, EVENTS, OUTS, type Draft, type NodeType } from "./graph";

export type DraftNode = Draft["nodes"][number];
export const STEP_Y = 150;
const BRANCH_X = 280;

export const BLANK: Draft = {
  nodes: [
    { id: "mulai", type: "entry", x: 0, y: 0, config: { event: "order_unpaid", reentry: "order" } },
    { id: "selesai", type: "end", x: 0, y: STEP_Y, config: {} },
  ],
  edges: [{ from: "mulai", out: "next", to: "selesai" }],
};

export const DEFAULTS: Record<Exclude<NodeType, "entry">, DraftNode["config"]> = {
  wait: { mode: "for", amount: 1, unit: "hour" },
  check: { condition: "paid", value: 0 },
  wait_until: { condition: "paid", value: 0, amount: 1, unit: "day" },
  split: { percent: 50 },
  popup: { title: "", body: "", button: "Lanjut bayar", link: "{link_bayar}" },
  cs_task: { title: "", note: "" },
  webhook: { name: "" },
  end: {},
};

/** Sisipkan langkah baru di cabang `out`; tujuan lama cabang itu menjadi tujuan langkah baru. */
export function insertAfter(d: Draft, fromId: string, out: string, type: Exclude<NodeType, "entry">, id: string): Draft {
  const from = d.nodes.find((n) => n.id === fromId);
  const outs = from ? OUTS[from.type] : [];
  const at = outs.findIndex(([k]) => k === out);
  if (!from || at < 0) return d;
  const old = d.edges.find((e) => e.from === fromId && e.out === out);
  const target = old && d.nodes.find((n) => n.id === old.to);
  const first = OUTS[type][0]?.[0];
  const x = outs.length > 1 ? from.x + (at === 0 ? -BRANCH_X / 2 : BRANCH_X / 2) : from.x;
  const y = from.y + STEP_Y;
  // Beri ruang hanya bila tujuan lama akan tertimpa.
  const push = target && first && target.y < y + STEP_Y ? y + STEP_Y - target.y : 0;
  return {
    nodes: [...d.nodes.map((n) => (push && target && n.id !== fromId && n.y >= target.y ? { ...n, y: n.y + push } : n)), { id, type, x, y, config: { ...DEFAULTS[type] } }],
    edges: [...d.edges.filter((e) => e !== old), { from: fromId, out, to: id }, ...(old && first ? [{ from: id, out: first, to: old.to }] : [])],
  };
}

/** Hapus langkah. Bila jalurnya jelas (satu tujuan), langkah sebelumnya langsung disambungkan ke tujuan itu. */
export function removeNode(d: Draft, id: string): Draft {
  const n = d.nodes.find((x) => x.id === id);
  if (!n || n.type === "entry") return d;
  const next = [...new Set(d.edges.filter((e) => e.from === id).map((e) => e.to))];
  const to = next.length === 1 && next[0] !== id ? next[0] : null;
  return {
    nodes: d.nodes.filter((x) => x.id !== id),
    edges: d.edges.filter((e) => e.from !== id).flatMap((e) => (e.to !== id ? [e] : to && to !== e.from ? [{ ...e, to }] : [])),
  };
}

const UNIT: Record<string, string> = { minute: "menit", hour: "jam", day: "hari" };
const len = (c: DraftNode["config"]) => `${c.amount || "?"} ${UNIT[String(c.unit)] ?? ""}`;
const cond = (c: DraftNode["config"]) => {
  const label = CONDITIONS[c.condition as keyof typeof CONDITIONS] ?? "Kondisi belum dipilih";
  return c.condition === "total_min" ? `${label} Rp${Number(c.value || 0).toLocaleString("id-ID")}` : label;
};
/** Satu kalimat isi langkah, tampil di kotaknya. */
export function summary(n: Pick<DraftNode, "type" | "config">): string {
  const c = n.config;
  switch (n.type) {
    case "entry": return EVENTS[c.event as keyof typeof EVENTS] ?? "Pemicu belum dipilih";
    case "wait":
      if (c.mode === "clock") return `${Number(c.days) ? `${c.days} hari lagi, ` : ""}pukul ${c.time || "?"} WIB`;
      return c.mode === "before_expiry" ? `Sampai ${len(c)} sebelum batas bayar` : len(c);
    case "check": return cond(c);
    case "wait_until": return `${cond(c)}, paling lama ${len(c)}`;
    case "split": return `A ${c.percent || 0}%, B ${100 - Number(c.percent || 0)}%`;
    case "popup": case "cs_task": return String(c.title || "Judul belum diisi");
    case "webhook": return String(c.name || "Nama kiriman belum diisi");
    default: return "Pelanggan keluar dari journey";
  }
}
