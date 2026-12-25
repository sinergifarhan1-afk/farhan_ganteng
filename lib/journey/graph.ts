/** Journey definition: node types, validation, and the starter template. Shared by the engine and the canvas. */
import { z } from "zod";

export const EVENTS = {
  order_unpaid: "Order transfer dibuat, belum dibayar",
  order_cod: "Order COD dibuat",
  order_paid: "Order dibayar",
  order_shipped: "Order dikirim (resi keluar)",
  order_delivered: "Paket sampai",
} as const;
export type JourneyEvent = keyof typeof EVENTS;

export const CONDITIONS = {
  paid: "Order sudah dibayar",
  other_order: "Sudah membeli lewat order lain",
  shipped: "Order sudah dikirim",
  total_min: "Total order minimal",
  has_visitor: "Browser pelanggan dikenali",
  promo_consent: "Mengizinkan pesan promo",
  popup_shown: "Pop-up sudah dilihat",
  popup_clicked: "Pop-up sudah diklik",
  cs_done: "Tugas CS sudah selesai",
} as const;
export type Condition = keyof typeof CONDITIONS;

export const STOPS = {
  paid: "Order dibayar",
  closed: "Order batal atau kedaluwarsa",
  other_order: "Membeli lewat order lain",
} as const;
export type Stop = keyof typeof STOPS;

export const UNITS = { minute: 1, hour: 60, day: 1440 } as const;
const MAX_WAIT_MINUTES = 90 * 1440;

const keys = <T extends object>(o: T) => Object.keys(o) as [Extract<keyof T, string>, ...Extract<keyof T, string>[]];
const text = (max: number, what: string) => z.string().trim().min(1, `${what} wajib diisi`).max(max, `${what} maksimal ${max} huruf`);
const unit = z.enum(["minute", "hour", "day"]);
const amount = z.number("Lama tunggu harus angka").int("Lama tunggu harus angka bulat").min(1, "Lama tunggu minimal 1");
const short = (v: { amount: number; unit: keyof typeof UNITS }) => v.amount * UNITS[v.unit] <= MAX_WAIT_MINUTES;
const tooLong = { message: "Lama tunggu maksimal 90 hari" };
const condition = { condition: z.enum(keys(CONDITIONS)), value: z.number().min(0).max(1e9).default(0) };

/** A path inside this store, or an https address. */
export const isLink = (v: string) => /^\/(?![/\\])/.test(v) || /^#/.test(v) || /^https:\/\/[^\s]+$/.test(v);

export const CONFIG = {
  entry: z.object({ event: z.enum(keys(EVENTS)), reentry: z.enum(["order", "once"]).default("order") }),
  wait: z.discriminatedUnion("mode", [
    z.object({ mode: z.literal("for"), amount, unit }).refine(short, tooLong),
    z.object({ mode: z.literal("before_expiry"), amount, unit }).refine(short, tooLong),
    z.object({ mode: z.literal("clock"), days: z.number().int().min(0).max(90), time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Jam harus berformat 09:30") }),
  ]),
  check: z.object(condition),
  wait_until: z.object({ ...condition, amount, unit }).refine(short, tooLong),
  split: z.object({ percent: z.number().int().min(1, "Bagian A minimal 1%").max(99, "Bagian A maksimal 99%") }),
  popup: z.object({
    title: text(80, "Judul pop-up"), body: text(300, "Isi pop-up"), button: text(30, "Tulisan tombol"),
    link: z.string().trim().max(500).refine((v) => v === "{link_bayar}" || isLink(v), "Link tombol harus diawali / atau https://"),
  }),
  cs_task: z.object({ title: text(80, "Judul tugas"), note: text(500, "Isi pesan") }),
  webhook: z.object({ name: text(60, "Nama kiriman").regex(/^[a-z0-9_]+$/, "Nama kiriman hanya huruf kecil, angka, dan garis bawah") }),
  end: z.object({}),
} as const;
export type NodeType = keyof typeof CONFIG;

export const NODE_LABEL: Record<NodeType, string> = {
  entry: "Mulai", wait: "Tunggu", check: "Cek kondisi", wait_until: "Tunggu sampai", split: "Bagi dua",
  popup: "Pop-up", cs_task: "Tugas CS", webhook: "Kirim ke n8n", end: "Selesai",
};
export const OUTS: Record<NodeType, readonly (readonly [string, string])[]> = {
  entry: [["next", "Lanjut"]], wait: [["next", "Lanjut"]], check: [["yes", "Ya"], ["no", "Tidak"]],
  wait_until: [["yes", "Ya"], ["timeout", "Waktu habis"]], split: [["a", "A"], ["b", "B"]],
  popup: [["next", "Lanjut"]], cs_task: [["next", "Lanjut"]], webhook: [["next", "Lanjut"]], end: [],
};

export type NodeOf<T extends NodeType> = { id: string; type: T; x: number; y: number; config: z.infer<(typeof CONFIG)[T]> };
export type JourneyNode = { [T in NodeType]: NodeOf<T> }[NodeType];
export interface Edge { from: string; out: string; to: string }
export interface Graph { nodes: JourneyNode[]; edges: Edge[] }

const id = z.string().regex(/^[A-Za-z0-9_-]{1,40}$/);
const coord = z.number().finite().min(-1e5).max(1e5);
/** Loose shape: a draft may be incomplete, but never malformed or huge. */
export const draftSchema = z.object({
  nodes: z.array(z.object({ id, type: z.enum(keys(CONFIG)), x: coord, y: coord, config: z.record(z.string().max(40), z.union([z.string().max(1000), z.number(), z.boolean()])) })).min(1).max(60),
  edges: z.array(z.object({ from: id, out: z.string().max(10), to: id })).max(120),
});
export type Draft = z.infer<typeof draftSchema>;

export const settingsSchema = z.object({
  stops: z.array(z.enum(keys(STOPS))).default(["paid", "closed", "other_order"]),
  holdout: z.number().int().min(0, "Kelompok pembanding minimal 0%").max(50, "Kelompok pembanding maksimal 50%").default(10),
});
export type JourneySettings = z.infer<typeof settingsSchema>;

export interface Problem { node: string | null; message: string }

/** Everything that must hold before a journey goes live. A valid graph never strands a customer. */
export function validate(draft: Draft): { graph: Graph; problems: Problem[] } {
  const problems: Problem[] = [];
  const add = (node: string | null, message: string) => problems.push({ node, message });
  const byId = new Map<string, JourneyNode>();
  for (const n of draft.nodes) {
    const r = CONFIG[n.type].safeParse(n.config);
    if (!r.success) for (const i of r.error.issues) add(n.id, i.message);
    if (byId.has(n.id)) add(n.id, "ID langkah dobel");
    byId.set(n.id, { ...n, config: r.success ? r.data : n.config } as JourneyNode);
  }
  const entries = draft.nodes.filter((n) => n.type === "entry");
  if (entries.length !== 1) add(null, "Journey harus punya tepat satu langkah Mulai");

  const next = new Map<string, string[]>();
  const used = new Set<string>();
  for (const e of draft.edges) {
    const from = byId.get(e.from), to = byId.get(e.to);
    if (!from || !to) { add(null, "Ada sambungan ke langkah yang sudah dihapus"); continue; }
    if (!OUTS[from.type].some(([k]) => k === e.out)) add(from.id, "Sambungan tidak dikenal");
    if (to.type === "entry") add(from.id, "Langkah Mulai tidak bisa menjadi tujuan");
    if (used.has(`${e.from}:${e.out}`)) add(from.id, "Satu cabang hanya boleh punya satu tujuan");
    used.add(`${e.from}:${e.out}`);
    next.set(e.from, [...(next.get(e.from) ?? []), e.to]);
  }
  for (const n of draft.nodes) for (const [k, label] of OUTS[n.type]) {
    if (!used.has(`${n.id}:${k}`)) add(n.id, OUTS[n.type].length > 1 ? `Cabang "${label}" belum disambungkan` : "Langkah ini belum disambungkan ke langkah berikutnya");
  }

  // Depth-first from the entry: finds loops and unreachable steps.
  const state = new Map<string, 1 | 2>();
  let loop = false;
  const visit = (at: string) => {
    state.set(at, 1);
    for (const t of next.get(at) ?? []) {
      if (state.get(t) === 1) loop = true;
      else if (!state.has(t)) visit(t);
    }
    state.set(at, 2);
  };
  if (entries[0]) visit(entries[0].id);
  if (loop) add(null, "Alur berputar. Setiap jalur harus berakhir di Selesai");
  if (entries.length === 1) for (const n of draft.nodes) if (!state.has(n.id)) add(n.id, "Langkah ini tidak terhubung dari Mulai");

  return { graph: { nodes: [...byId.values()], edges: draft.edges }, problems };
}

export const findNode = (g: Graph, nodeId: string) => g.nodes.find((n) => n.id === nodeId);
export const follow = (g: Graph, nodeId: string, out: string) => g.edges.find((e) => e.from === nodeId && e.out === out)?.to ?? null;

/** Starter template "Belum bayar": 1 hour after the order, then 3 hours before the payment expires. */
export const UNPAID_TEMPLATE: Draft = {
  nodes: [
    { id: "mulai", type: "entry", x: 0, y: 0, config: { event: "order_unpaid", reentry: "order" } },
    { id: "tunggu1", type: "wait", x: 0, y: 130, config: { mode: "for", amount: 1, unit: "hour" } },
    { id: "popup1", type: "popup", x: 0, y: 260, config: { title: "Pesananmu masih menunggu", body: "Hai {nama}, order {order} belum dibayar. Selesaikan pembayarannya supaya bisa segera kami kirim.", button: "Lanjut bayar", link: "{link_bayar}" } },
    { id: "tunggu2", type: "wait", x: 0, y: 390, config: { mode: "before_expiry", amount: 3, unit: "hour" } },
    { id: "tugas1", type: "cs_task", x: 0, y: 520, config: { title: "Bantu selesaikan pembayaran", note: "Halo Kak {nama}, order {order} sebesar {total} belum dibayar dan segera kedaluwarsa. Ada yang bisa kami bantu? Link pembayaran: {link_bayar}" } },
    { id: "selesai", type: "end", x: 0, y: 650, config: {} },
  ],
  edges: [
    { from: "mulai", out: "next", to: "tunggu1" }, { from: "tunggu1", out: "next", to: "popup1" },
    { from: "popup1", out: "next", to: "tunggu2" }, { from: "tunggu2", out: "next", to: "tugas1" },
    { from: "tugas1", out: "next", to: "selesai" },
  ],
};
