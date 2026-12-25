import { STORES } from "@/lib/store/site";

/** Jalankan fn dengan tanda pop-up toko dinyalakan atau dimatikan, lalu kembalikan seperti semula. */
export async function withPopups(storeId: string, fn: () => Promise<void>, on = true): Promise<void> {
  const s = STORES[storeId];
  const before = s.popups;
  s.popups = on;
  try { await fn(); } finally { s.popups = before; }
}
