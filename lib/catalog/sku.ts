/** Kode SKU lama (Shopee lama) ke kode di master "Nama SKU Reglow (perpack)". */
const LEGACY: Record<string, string> = {
  RGFW: "RG-SPC-90",
  RGTN: "RG-SPB-150",
  RGDC: "RG-RJ-20",
  RGNC: "RG-IW-20",
  RGSR: "RG-PG-20",
  RGSM: "RG-UGSM",
  RGMO: "RG-CB-30",
  RGSS: "RG-SL-30",
  RGPS: "RG-TE-20",
  RGPCH: "RG-PCH",
  DARKSPOT: "RG-RJ-20 RG-SPB-150 RG-SPC-90 RG-PG-20 RG-IW-20 RG-PCH",
  "RG-PG-20PCH": "RG-PG-20 RG-PCH",
};

/**
 * SKU rapi dari SKU Shopee: kode baru, dipisah spasi. Kode lama diganti, pemisah (+, -, X) dan angka 1 dibuang.
 * Satu kode berakhiran " 2" (isi 2 pcs) dipertahankan. Kode di luar daftar dibiarkan apa adanya.
 */
export function normalizeSku(raw: string | null | undefined): string | null {
  const s = String(raw ?? "").trim();
  if (!s) return null;
  const tokens = s.toUpperCase().match(/[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*/g) ?? [];
  const out = tokens.filter((t) => t !== "X").flatMap((t) => (LEGACY[t] ?? t).split(" "));
  if (!out.length) return null;
  return out.join(" ") + (out.length === 1 && /\s2$/.test(s) ? " 2" : "");
}
