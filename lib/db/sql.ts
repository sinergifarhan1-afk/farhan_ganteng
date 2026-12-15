/** Antarmuka query tipis: sama untuk PGlite (tes) dan postgres.js (produksi). */
export interface Db {
  query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<T[]>;
  tx<T>(fn: (db: Db) => Promise<T>): Promise<T>;
}
