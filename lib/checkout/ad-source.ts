/**
 * Sumber iklan sebuah order dari UTM yang tersimpan.
 * Konvensi Meta/TikTok: utm_campaign = campaign, utm_term = ad set / ad group, utm_content = ad.
 * Nilainya bisa ID atau nama, tergantung parameter URL di iklan.
 */
export interface AdSource { platform: string; campaign: string; adset: string; ad: string }

const PLATFORMS: [RegExp, string][] = [
  [/^(ig|instagram)$/i, "Instagram"],
  [/^(fb|facebook|meta)$/i, "Facebook"],
  [/^(an|audience_network|messenger|msg|th|threads)$/i, "Meta"],
  [/^(tiktok|tt)$/i, "TikTok"],
  [/^google$/i, "Google"],
];

function platformOf(utm: Record<string, string>): string {
  const src = (utm.utm_source ?? "").trim();
  for (const [re, name] of PLATFORMS) if (re.test(src)) return name;
  if (utm.ttclid) return "TikTok";
  if (utm.fbclid) return "Meta";
  return src || "-";
}

export function adSource(utm: Record<string, string> | null | undefined): AdSource | null {
  if (!utm) return null;
  const campaign = (utm.utm_campaign ?? "").trim();
  const adset = (utm.utm_term ?? "").trim();
  const ad = (utm.utm_content ?? "").trim();
  if (!campaign && !adset && !ad) return null;
  return { platform: platformOf(utm), campaign: campaign || "-", adset: adset || "-", ad: ad || "-" };
}
