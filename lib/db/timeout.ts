export class DbTimeoutError extends Error {
  constructor(ms: number) {
    super(`Query database melebihi ${ms} ms.`);
    this.name = "DbTimeoutError";
  }
}

/**
 * Batas waktu di sisi klien. statement_timeout di server tidak menolong bila soket ke pooler
 * sudah putus diam-diam: query menunggu selamanya dan semua permintaan berikutnya ikut antre.
 */
export function withTimeout<T>(work: Promise<T>, ms: number, onTimeout: () => void): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      onTimeout();
      reject(new DbTimeoutError(ms));
    }, ms);
  });
  return Promise.race([work, limit]).finally(() => clearTimeout(timer));
}
