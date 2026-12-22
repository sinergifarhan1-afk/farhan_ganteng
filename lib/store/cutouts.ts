/**
 * Foto produk tanpa latar untuk tema "space" (mybeautyspace.id), disimpan di public/store/produk/<id produk>.webp.
 * tint = warna kartu di belakang foto. Produk yang tidak terdaftar memakai foto katalog biasa.
 * Menambah produk: taruh file webp transparan bernama ID produk, lalu tambahkan barisnya di sini.
 */
const TINTS: Record<number, string> = {
  10: "#E1F8B8", // Reglow Facial Wash Skin Purifying
  12: "#D5F2DC", // Reglow Rejuvenating Intensive Cream
  17: "#FFD3B0", // Reglow Sunscreen Luxury SPF 50
  20: "#F6D0CF", // Reglow 5 Second Peeling
  139: "#DCCBFA", // Amura Spotless Radiance Dark Spot
  147: "#DDE4C6", // Amura CeraBright Barrier Sunscreen
  151: "#F3D9C9", // Amura Eye-See Peptide Serum
  159: "#E2E5CF", // Amura Essentials Gentle Cleanser
  174: "#C9E5FC", // Amura Stay Young Retinol Serum
  180: "#CFE3F7", // Amura Stay Young Cleanser Toner
  186: "#C6E6E1", // Amura Ageless Ultra Night Cream
  188: "#F8E6AE", // Amura Vibrant Plus Gold Serum
};

export const CUTOUT_IDS = Object.keys(TINTS).map(Number);

export function cutoutOf(id: number | string): { cutout?: string; tint?: string } {
  const tint = TINTS[Number(id)];
  return tint ? { cutout: `/store/produk/${Number(id)}.webp`, tint } : {};
}
