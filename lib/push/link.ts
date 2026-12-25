/** Tautan yang boleh dipasang di pop-up dan notifikasi: halaman toko ini ("/…", "#/…") atau https. */
export function isSafeLink(v: string): boolean {
  if (/[\s\\\u0000-\u001f]/.test(v)) return false;
  if (v.startsWith("#/")) return true;
  if (v.startsWith("/")) return !v.startsWith("//");
  try {
    const u = new URL(v);
    return u.protocol === "https:" && !u.username && !u.password;
  } catch {
    return false;
  }
}

export const LINK_HELP = "Tautan harus diawali https://, / atau #/ dan tanpa spasi.";
