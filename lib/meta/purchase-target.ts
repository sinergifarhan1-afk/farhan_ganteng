/**
 * Purchase hanya ke Pixel milik akun iklan yang diklik terakhir sebelum order, supaya satu order
 * tidak diklaim beberapa akun iklan sekaligus (atribusi "lihat iklan 1 hari").
 * Urutan: parameter rg_px di link iklan → akun iklan dari ID ad/ad set/campaign di UTM → kosong (= semua Pixel).
 */
import type { Db } from "@/lib/db/sql";
import { accountOf, resolveAdInfo } from "@/lib/checkout/ad-names";
import { pixelAccounts, type Pixel } from "./pixels";
import type { StoreDef } from "@/lib/store/site";

type Utm = Record<string, string> | null | undefined;
export interface TargetOptions { now: Date; fetchFn?: (url: string, init?: RequestInit) => Promise<Response>; site?: Pick<StoreDef, "id"> | null }

export async function purchasePixelKeys(db: Db, pixels: Pixel[], utm: Utm, o: TargetOptions): Promise<string[]> {
  if (!utm || !pixels.length) return [];
  const px = (utm.rg_px ?? "").toLowerCase().trim();
  if (px && pixels.some((p) => p.key === px)) return [px];
  try {
    const accounts = await pixelAccounts(db, o.site);
    if (!accounts.size) return [];
    const ids = [utm.utm_content, utm.utm_term, utm.utm_campaign, utm.utm_id].map((v) => (v ?? "").trim()).filter(Boolean);
    const tokens = [process.env.META_ADS_TOKEN ?? "", ...pixels.map((p) => p.token)];
    const info = await resolveAdInfo(db, ids, { tokens, now: o.now, fetchFn: o.fetchFn });
    const acc = accountOf(info, utm);
    if (!acc) return [];
    return pixels.filter((p) => accounts.get(p.key) === acc.id).map((p) => p.key);
  } catch {
    return []; // pelacakan tidak boleh menghalangi checkout
  }
}
