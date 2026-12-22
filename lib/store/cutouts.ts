/**
 * Foto produk tanpa latar untuk tema "space" (mybeautyspace.id), disimpan di public/store/produk/<id produk>.webp.
 * Produk yang tidak terdaftar memakai foto katalog biasa.
 * Menambah produk: taruh file webp transparan bernama ID produk, lalu tambahkan ID-nya di sini.
 */
export const CUTOUT_IDS: readonly number[] = [
  10, // Reglow Facial Wash Skin Purifying
  12, // Reglow Rejuvenating Intensive Cream
  17, // Reglow Sunscreen Luxury SPF 50
  20, // Reglow 5 Second Peeling
  139, // Amura Spotless Radiance Dark Spot
  147, // Amura CeraBright Barrier Sunscreen
  151, // Amura Eye-See Peptide Serum
  159, // Amura Essentials Gentle Cleanser
  174, // Amura Stay Young Retinol Serum
  180, // Amura Stay Young Cleanser Toner
  186, // Amura Ageless Ultra Night Cream
  188, // Amura Vibrant Plus Gold Serum
];

export function cutoutOf(id: number | string): { cutout?: string } {
  return CUTOUT_IDS.includes(Number(id)) ? { cutout: `/store/produk/${Number(id)}.webp` } : {};
}
