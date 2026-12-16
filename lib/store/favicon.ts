/** Tujuan ikon tab (favicon): logo toko dari pengaturan, atau null bila belum diisi. */
export function faviconTarget(logo: unknown, mediaUrl: (path: string) => string): string | null {
  if (typeof logo !== "string" || logo.trim() === "") return null;
  const v = logo.trim();
  return /^https?:\/\//.test(v) ? v : mediaUrl(v.replace(/^\/+/, ""));
}
