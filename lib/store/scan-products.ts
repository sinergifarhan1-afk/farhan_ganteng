/**
 * Produk yang boleh direkomendasikan Scan Wajah (tema "space"), menurut klaim di nama produknya.
 * Kunci = ID produk Shopee (sama di semua toko, karena katalog tiap toko disalin dari Shopee yang sama). `for` = seberapa cocok (0-1) untuk tiap temuan; `strong` = retinol atau eksfoliasi,
 * hanya ditampilkan bila pembeli menjawab tidak hamil/menyusui dan tidak sensitif.
 * Produk yang tidak terbit atau stoknya habis otomatis dilewati.
 */
export type ScanNeed = "kilap" | "merah" | "noda" | "tekstur" | "kering";
export interface ScanInfo {
  step: "pembersih" | "perawatan" | "pelembap" | "sunscreen";
  for: Partial<Record<ScanNeed, number>>;
  strong?: true;
}

export const SCAN_PRODUCTS: Record<string, ScanInfo> = {
  "22711607802": { step: "pembersih", for: { kilap: 1, tekstur: 0.4 } }, // Reglow Facial Wash Skin Purifying
  "24063224309": { step: "pembersih", for: { kering: 1, merah: 0.7, noda: 0.2 } }, // Amura Essentials Gentle Cleanser
  "29853776607": { step: "perawatan", for: { kering: 1, merah: 0.8 } }, // Reglow Ceramides Expert Hydrating Toner
  "43302372828": { step: "perawatan", for: { noda: 1 } }, // Amura Spotless Radiance Dark Spot
  "6304281083": { step: "perawatan", for: { noda: 0.6, tekstur: 0.6 } }, // Amura Vibrant Plus Gold Serum
  "42057550175": { step: "perawatan", for: { kilap: 0.9, tekstur: 0.9 }, strong: true }, // Reglow 5 Second Peeling
  "10556989671": { step: "perawatan", for: { tekstur: 1, noda: 0.5 }, strong: true }, // Amura Stay Young Retinol Serum
  "21768846856": { step: "pelembap", for: { kilap: 0.6, tekstur: 0.4, merah: 0.3 } }, // Reglow Rejuvenating Intensive Cream
  "26503773574": { step: "pelembap", for: { kering: 1, merah: 1 } }, // Reglow 7x Ceramide Barrier Repair Gel
  "6593751106": { step: "pelembap", for: { noda: 0.8, tekstur: 0.4 } }, // Amura Ageless Ultra Night Cream
  "27253773838": { step: "sunscreen", for: { kilap: 0.7, tekstur: 0.2 } }, // Reglow Sunscreen Luxury SPF 50
  "27528405405": { step: "sunscreen", for: { kering: 0.8, noda: 0.8, merah: 0.6 } }, // Amura CeraBright Barrier Sunscreen
};

export function scanInfoOf(shopeeId: string | null | undefined): { scan?: ScanInfo } {
  const scan = shopeeId ? SCAN_PRODUCTS[String(shopeeId)] : undefined;
  return scan ? { scan } : {};
}
