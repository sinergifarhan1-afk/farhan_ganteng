import { provinceOf } from "@/lib/checkout/region";
import { KABUPATEN, KOTA, KOTA_KEMBAR } from "./wilayah";

const key = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
const KOTA_SET = new Set(KOTA.map(key));
const KAB_SET = new Set(KABUPATEN.map(key));
const KEMBAR = new Map(Object.entries(KOTA_KEMBAR).map(([k, v]) => [key(k), new Set(v.map(key))]));

/** Ejaan / nama lama di data RajaOngkir -> nama resmi. */
const PROVINCE_ALIAS: Record<string, string> = { nanggroeacehdarussalam: "Aceh", bangkabelitung: "Kepulauan Bangka Belitung" };
const CITY_ALIAS: Record<string, string> = { padangsidempuan: "Kota Padangsidimpuan", malukutenggarabarat: "Kabupaten Kepulauan Tanimbar", tobasamosir: "Kabupaten Toba" };
const noParen = (s: string) => s.replace(/\(.*?\)/g, " ").replace(/\s+/g, " ").trim();

/** "Bogor" + kecamatan -> "Kota Bogor" / "Kabupaten Bogor". Nama yang tidak dikenal dikembalikan apa adanya. */
export function fullCity(city: string, kecamatan: string): string {
  const c = noParen(city);
  if (/^(kota|kabupaten)\s/i.test(c) && !KAB_SET.has(key(c))) return c;
  const bare = c.replace(/^kab\.?\s+/i, "");
  if (bare !== c) return `Kabupaten ${bare}`;
  const k = key(c);
  if (CITY_ALIAS[k]) return CITY_ALIAS[k];
  const twin = KEMBAR.get(k);
  if (twin) return `${twin.has(key(kecamatan)) ? "Kota" : "Kabupaten"} ${c}`;
  if (KOTA_SET.has(k)) return `Kota ${c}`;
  if (KAB_SET.has(k)) return `Kabupaten ${c}`;
  return c;
}

export interface Region { kelurahan: string; kecamatan: string; city: string; province: string; postal_code: string }

/** Label "Kelurahan, Kecamatan, Kota, Provinsi, 12345" -> bagian-bagiannya. null bila bentuknya tidak dikenali. */
export function parseRegion(label: string): Region | null {
  const parts = label.split(",").map((s) => s.trim()).filter(Boolean);
  const last = parts[parts.length - 1] ?? "";
  const hasZip = /^[\d-]+$/.test(last);
  if (hasZip) parts.pop();
  if (parts.length < 3) return null;
  const [rawKec, city, rawProv] = parts.slice(-3);
  const prov = noParen(rawProv);
  // Provinsi tidak dikenal hanya dipercaya bila ada kode pos di belakangnya (bentuk label lengkap).
  const province = provinceOf(prov) || PROVINCE_ALIAS[key(prov)] || (hasZip ? prov : "");
  if (!province) return null;
  const kecamatan = noParen(rawKec).replace(/\s+-\s+kota$/i, ""); // "Bogor Selatan - Kota"
  return {
    kelurahan: parts.length > 3 ? parts[parts.length - 4] : "",
    kecamatan, city: fullCity(city, kecamatan), province,
    postal_code: hasZip && /^\d{5}$/.test(last) ? last : "",
  };
}
