/**
 * Foto toko disajikan lewat /media/<path> di domain toko sendiri: route itu mengambil file asli dari
 * Supabase Storage sekali, mengecilkannya ke WebP, lalu CDN Vercel menyimpannya setahun. Dengan begitu
 * kuota egress Supabase tidak habis oleh setiap pengunjung (lihat app/media/[...path]/route.ts).
 */
const enc = (path: string) => path.split("/").map(encodeURIComponent).join("/");

/** URL foto untuk ditampilkan di halaman toko/admin. Gambar statis situs (/covers/...) dan URL penuh dipakai apa adanya. */
export function mediaUrl(path: string): string {
  if (/^(https?:)?\/\//.test(path) || path.startsWith("/")) return path;
  return `/media/${enc(path)}`;
}

/** URL file asli di Supabase Storage (bucket public-media), untuk diambil di server. */
export function originUrl(path: string): string {
  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "");
  return `${base}/storage/v1/object/public/public-media/${enc(path)}`;
}

const FOLDERS = new Set(["products", "categories", "banners", "store", "reviews", "routines", "uploads"]);

/** Path aman dari segmen URL: hanya folder media toko, tanpa "..". Folder "popup" hanya untuk toko yang memakai pop-up. */
export function safeMediaPath(parts: string[], popups = false): string | null {
  if (!parts.length || !(FOLDERS.has(parts[0]) || (popups && parts[0] === "popup"))) return null;
  if (parts.some((p) => !p || p === "." || p === ".." || p.includes("\\"))) return null;
  return parts.join("/");
}

export const MEDIA_WIDTHS = [360, 720, 1080] as const;
/** Lebar keluaran dibulatkan ke ukuran yang disediakan (default 720), supaya cache CDN tidak pecah. */
export function mediaWidth(w: string | null): number {
  const n = Number(w);
  if (!Number.isFinite(n) || n <= 0) return 720;
  return MEDIA_WIDTHS.find((x) => x >= n) ?? MEDIA_WIDTHS[MEDIA_WIDTHS.length - 1];
}
