/** Catatan pop-up dan notifikasi hanya ada di toko yang memakai pop-up. Toko lain: event, peta browser, dan SQL laporannya persis seperti sebelumnya. */
import { STORES } from "@/lib/store/site";
import { EVENTS, isInternal, type EventName } from "./events";

export const internalOn = (storeId: string): boolean => STORES[storeId]?.popups === true;

const NAMES = (Object.keys(EVENTS) as EventName[]).filter(isInternal).map((n) => `'${n}'`).join(", ");
/** Potongan syarat SQL laporan: catatan internal tidak mengubah angka pengunjung. */
export const andNotInternal = (storeId: string) => (internalOn(storeId) ? ` and event not in (${NAMES})` : "");
