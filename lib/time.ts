/** Nilai <input type="datetime-local"> (WIB) -> ISO dengan zona +07:00. */
export function fromJakartaInput(v: string | null | undefined): string | null {
  return v ? `${v.slice(0, 16)}:00+07:00` : null;
}

/** Waktu tersimpan -> nilai <input type="datetime-local"> dalam WIB. */
export function toJakartaInput(v: string | Date | null | undefined): string | null {
  if (!v) return null;
  const wib = new Date(new Date(v).getTime() + 7 * 3600 * 1000);
  return wib.toISOString().slice(0, 16);
}
