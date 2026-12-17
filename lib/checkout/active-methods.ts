/**
 * Metode pembayaran yang aktif di akun Midtrans (Snap Preferences). Disimpan di pengaturan dan dipakai ulang
 * selama 6 jam; bila Midtrans gagal dihubungi, daftar terakhir tetap dipakai.
 */
import type { Db } from "@/lib/db/sql";
import { getSetting, putSetting } from "@/lib/settings";
import type { CheckoutSettings } from "./config";
import { midtrans, PAY_METHODS, type MidtransClient } from "./midtrans";

const KEY = "midtrans_active_channels";
const MAX_AGE_MS = 6 * 60 * 60_000;

interface Cached { channels: string[]; at: string }

export async function activeChannels(db: Db, client: Pick<MidtransClient, "getActiveChannels">, now = new Date(), force = false): Promise<string[] | null> {
  const cached = (await getSetting<Cached | null>(db, KEY)) ?? null;
  const fresh = cached && Array.isArray(cached.channels) && now.getTime() - new Date(cached.at).getTime() < MAX_AGE_MS;
  if (fresh && !force) return cached.channels;
  if (!client.getActiveChannels) return cached?.channels ?? null;
  try {
    const channels = await client.getActiveChannels();
    await putSetting(db, KEY, { channels, at: now.toISOString() });
    return channels;
  } catch (e) {
    if (force) throw e;
    return cached?.channels ?? null;
  }
}

/** Untuk admin: label metode yang tampil di checkout dan kapan daftarnya diambil. */
export interface ActiveInfo { labels: string[]; at: string }
export const activeLabels = (channels: string[]) => Object.keys(PAY_METHODS).filter((k) => channels.includes(k)).map((k) => PAY_METHODS[k].label);
export async function activeChannelsInfo(db: Db): Promise<ActiveInfo | null> {
  const c = (await getSetting<Cached | null>(db, KEY)) ?? null;
  return c && Array.isArray(c.channels) ? { labels: activeLabels(c.channels), at: c.at } : null;
}

/** Pengaturan checkout + daftar metode aktif Midtrans (null bila Midtrans belum diatur / belum pernah terbaca). */
export async function withActiveChannels(
  db: Db, settings: CheckoutSettings, keys: { serverKey: string; production: boolean },
): Promise<CheckoutSettings & { midtrans_active: string[] | null }> {
  if (!keys.serverKey) return { ...settings, midtrans_active: null };
  const client = midtrans({ serverKey: keys.serverKey, production: keys.production, siteUrl: "" });
  return { ...settings, midtrans_active: await activeChannels(db, client) };
}
