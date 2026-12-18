/** Tampilan pesanan di halaman akun: timeline status, riwayat resi, link beli lagi. */

export interface StepOrder {
  created_at: Date | string; payment_status: string; paid_at: Date | string | null;
  resi: string; shipping_status: string; lincah_order_id: string;
}
export interface Step { key: "dibuat" | "dibayar" | "dikemas" | "dikirim" | "diterima"; title: string; done: boolean }

const DELIVERED = /deliver(ed)?$|received|diterima|selesai|done|success|complete/i;
const SHIPPING = /ship|transit|on[_ ]?deliver|dikirim|picked|manifest|delivery/i;

export function orderSteps(o: StepOrder): { label: string; tone: "wait" | "go" | "done" | "fail"; steps: Step[] } {
  const ship = String(o.shipping_status || "");
  const paid = o.payment_status === "paid" || o.payment_status === "cod";
  const delivered = DELIVERED.test(ship);
  // Nomor resi ada = paket sudah diserahkan ke kurir.
  const shipped = delivered || !!o.resi || SHIPPING.test(ship);
  const packed = shipped || paid;
  const steps: Step[] = [
    { key: "dibuat", title: "Pesanan Dibuat", done: true },
    { key: "dibayar", title: o.payment_status === "cod" ? "COD Dikonfirmasi" : "Dibayar", done: paid },
    { key: "dikemas", title: "Dikemas", done: packed },
    { key: "dikirim", title: "Dikirim", done: shipped },
    { key: "diterima", title: "Diterima", done: delivered },
  ];
  if (o.payment_status === "failed") return { label: "Dibatalkan", tone: "fail", steps };
  if (o.payment_status === "refunded") return { label: "Dana Dikembalikan", tone: "fail", steps };
  if (delivered) return { label: "Pesanan Diterima", tone: "done", steps };
  if (shipped) return { label: "Dikirim", tone: "go", steps };
  if (packed) return { label: "Dikemas", tone: "go", steps };
  return { label: "Menunggu Pembayaran", tone: "wait", steps };
}

export interface TrackLine { time: string; text: string; place: string }
const pick = (e: Record<string, unknown>, keys: string[]) => {
  for (const k of keys) if (e[k] !== undefined && e[k] !== null && String(e[k]).trim()) return String(e[k]).trim();
  return "";
};
/** Riwayat perjalanan paket dari respons tracking Lincah (bentuknya bisa berbeda per kurir). Terbaru dulu. */
export function trackHistory(raw: unknown): TrackLine[] {
  const seen = new Set<unknown>();
  let list: unknown[] = [];
  const walk = (v: unknown, depth: number) => {
    if (list.length || !v || typeof v !== "object" || seen.has(v) || depth > 4) return;
    seen.add(v);
    if (Array.isArray(v)) { if (v.length && typeof v[0] === "object") list = v; return; }
    for (const k of ["history", "histories", "manifest", "manifests", "tracking", "trackings", "track", "logs", "data", "result"]) walk((v as Record<string, unknown>)[k], depth + 1);
  };
  walk(raw, 0);
  const lines = list.filter((e): e is Record<string, unknown> => !!e && typeof e === "object").map((e) => ({
    time: pick(e, ["date", "datetime", "time", "created_at", "manifest_date", "timestamp", "updated_at"]),
    text: pick(e, ["desc", "description", "status", "note", "message", "manifest_description", "keterangan"]),
    place: pick(e, ["city", "location", "city_name", "place", "lokasi"]),
  })).filter((l) => l.text);
  return lines.sort((a, b) => (a.time < b.time ? 1 : a.time > b.time ? -1 : 0));
}

/** Link checkout berisi produk & jumlah yang sama (validasi harga/stok terjadi di halaman checkout). */
export function reorderUrl(items: { id: string; qty: number }[]): string {
  const map = new Map<string, number>();
  for (const i of items ?? []) if (i?.id && Number(i.qty) > 0) map.set(String(i.id), (map.get(String(i.id)) ?? 0) + Math.floor(Number(i.qty)));
  if (!map.size) return "";
  return "/checkout?rg_items=" + encodeURIComponent([...map].map(([id, q]) => `${id}:${q}`).join(",")) + "&rg_keep=1";
}
