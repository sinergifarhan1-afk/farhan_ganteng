/**
 * Kata kunci ulasan (chip "Cepat Meresap (n)" seperti Shopee) dan bahan "Rangkuman Penilaian".
 * Dicocokkan ke isi ulasan dengan regex Postgres (~*). Hitungannya dari ulasan asli, tidak dikarang.
 * aspect/phrase: dipakai di Rangkuman Penilaian bila kata kunci ini termasuk yang paling sering disebut.
 */
export interface ReviewKeyword { key: string; label: string; re: string; aspect?: string; phrase?: string }

export const REVIEW_KEYWORDS: ReviewKeyword[] = [
  { key: "meresap", label: "Cepat Meresap", re: "(meresap|menyerap|daya serap|penyerapan)", aspect: "Penyerapan", phrase: "Cepat meresap dan terasa ringan di wajah" },
  { key: "lembut", label: "Tekstur Lembut", re: "lembut", aspect: "Tekstur", phrase: "Lembut dan nyaman dipakai" },
  { key: "cerah", label: "Wajah Cerah", re: "(cerah|glowing|glow)", aspect: "Pencerahan", phrase: "Wajah terlihat lebih cerah" },
  { key: "lembap", label: "Melembapkan", re: "(lembab|lembap|moist|kering)", aspect: "Kelembapan", phrase: "Kulit terasa halus dan tidak kering" },
  { key: "lengket", label: "Tidak Lengket", re: "(tidak|gak|ga|nggak|ngga|gk|ngk) lengket", aspect: "Rasa di kulit", phrase: "Tidak lengket saat dipakai" },
  { key: "wangi", label: "Wangi", re: "(wangi|harum)", aspect: "Aroma", phrase: "Wanginya lembut dan menyegarkan" },
  { key: "ori", label: "Original", re: "\\m(original|ori|asli)\\M" },
  { key: "kirim", label: "Pengiriman Cepat", re: "((pengiriman|pengirimannya|kirim|sampai|datang)[^.\\n]{0,25}cepat|cepat sampai)" },
  { key: "packing", label: "Packing Aman", re: "(packing|paking|kemasan|packaging)[^.\\n]{0,25}(aman|rapi|rapih|bagus)" },
];

export const keywordByKey = (key: unknown) => REVIEW_KEYWORDS.find((k) => k.key === key) ?? null;

/** Untuk browser: tanpa regex. */
export const publicKeywords = () => REVIEW_KEYWORDS.map(({ key, label, aspect, phrase }) => ({ key, label, aspect: aspect ?? "", phrase: phrase ?? "" }));
