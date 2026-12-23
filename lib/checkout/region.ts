/**
 * Provinsi Indonesia dan aturan COD per provinsi (Pengaturan Checkout → COD tidak tersedia di provinsi).
 * Dipakai server (placeOrder) dan browser (rgcs.js punya salinan kecil fungsi provinceOf yang sama).
 */
export const PROVINCES = [
  "Aceh", "Sumatera Utara", "Sumatera Barat", "Riau", "Kepulauan Riau", "Jambi", "Sumatera Selatan", "Kepulauan Bangka Belitung",
  "Bengkulu", "Lampung", "DKI Jakarta", "Jawa Barat", "Banten", "Jawa Tengah", "DI Yogyakarta", "Jawa Timur", "Bali",
  "Nusa Tenggara Barat", "Nusa Tenggara Timur", "Kalimantan Barat", "Kalimantan Tengah", "Kalimantan Selatan", "Kalimantan Timur",
  "Kalimantan Utara", "Sulawesi Utara", "Gorontalo", "Sulawesi Tengah", "Sulawesi Barat", "Sulawesi Selatan", "Sulawesi Tenggara",
  "Maluku", "Maluku Utara", "Papua", "Papua Barat", "Papua Barat Daya", "Papua Tengah", "Papua Pegunungan", "Papua Selatan",
] as const;

/** Kunci pembanding: huruf kecil, tanpa tanda baca/kurung, "provinsi"/"daerah istimewa" diseragamkan. */
export function provinceKey(s: string): string {
  return String(s ?? "").toLowerCase()
    .replace(/\(.*?\)/g, " ")
    .replace(/^\s*provinsi\s+/, "")
    .replace(/daerah\s+istimewa/g, "di")
    .replace(/daerah\s+khusus\s+ibukota/g, "dki")
    .replace(/[^a-z ]/g, " ")
    .replace(/\s+/g, " ").trim();
}
const BY_KEY = new Map(PROVINCES.map((p) => [provinceKey(p), p as string]));

/** Provinsi dari label kecamatan "Kel, Kec, Kota, Provinsi, 12345". "" bila tidak dikenali. */
export function provinceOf(label: string): string {
  const parts = String(label ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  for (let i = parts.length - 1; i >= 0 && i >= parts.length - 3; i--) {
    const hit = BY_KEY.get(provinceKey(parts[i]));
    if (hit) return hit;
  }
  return "";
}

export function codBlocked(label: string, blocked: readonly string[]): boolean {
  if (!blocked?.length) return false;
  const p = provinceOf(label);
  return !!p && blocked.some((b) => provinceKey(b) === provinceKey(p));
}
