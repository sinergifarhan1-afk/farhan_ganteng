import type { Db } from "@/lib/db/sql";
import { buildCatalog } from "@/lib/catalog/builder";
import { importCatalog } from "@/lib/catalog/importer";
import type { Brand } from "@/lib/store/site";

type Upload = { name: string; data: Uint8Array };

/** Ringkasan pratinjau: sama dengan halaman impor Laravel. Melempar CatalogError kalau file salah. */
export function previewImport(files: Upload[]): string {
  const built = buildCatalog(files);
  const variants = built.reduce((n, p) => n + p.variants.length, 0);
  const cats = new Set(built.flatMap((p) => p.categories)).size;
  return `${built.length} produk, ${variants} varian, ${cats} kategori siap diimpor.`;
}

export function runImport(db: Db, files: Upload[], brand: Brand = "reglow") {
  return importCatalog(db, buildCatalog(files), brand);
}
