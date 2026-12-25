"use server";
import { ZodError } from "zod";
import type { Result } from "./actions";
import type { Perm } from "@/lib/admin/roles";
import { requireAdmin } from "@/lib/admin/session";
import { db } from "@/lib/db/server";
import type { Db } from "@/lib/db/sql";
import { BLANK } from "@/lib/journey/edit";
import type { Problem } from "@/lib/journey/graph";
import { ensureJourneyTables } from "@/lib/journey/schema";
import { createJourney, deleteJourney, finishTask, publish, saveControls, saveDraft, setEntry, setSending, stopAll, tickSecret } from "@/lib/journey/store";
import { currentStore } from "@/lib/store/site";

async function guarded<T>(perm: Perm, fn: (d: Db, store: string, email: string) => Promise<T>, message?: string | ((data: T) => string)): Promise<Result<T>> {
  try {
    const { email } = await requireAdmin(perm);
    const site = currentStore();
    if (!site.journeys) throw new Error("Journey tidak tersedia di toko ini.");
    const d = db();
    await ensureJourneyTables(d);
    const data = await fn(d, site.id, email);
    return { ok: true, data, message: typeof message === "function" ? message(data) : message };
  } catch (e) {
    if (e instanceof ZodError) return { ok: false, error: e.issues.map((i) => i.message).join(". ") };
    return { ok: false, error: e instanceof Error ? e.message : "Terjadi kesalahan." };
  }
}
type DraftInput = { name: string; draft: unknown; settings: unknown };

export const createJourneyAction = async (name: string, from: "unpaid" | "blank") =>
  guarded("store", (d, s) => createJourney(d, s, name, from === "blank" ? BLANK : undefined), "Journey dibuat.");

export const saveJourneyAction = async (id: number, input: DraftInput): Promise<Result<Problem[]>> =>
  guarded("store", (d, s) => saveDraft(d, s, Number(id), input), (p) => (p.length ? `Draf disimpan. Masih ada ${p.length} hal yang perlu dilengkapi sebelum tayang.` : "Draf disimpan."));

export const publishJourneyAction = async (id: number, input: DraftInput) => guarded("store", async (d, s, email) => {
  await saveDraft(d, s, Number(id), input);
  return publish(d, s, Number(id), email);
}, (v) => `Versi ${v} tayang. Order baru mulai sekarang akan masuk ke journey ini.`);

export const setEntryAction = async (id: number, open: boolean) => guarded("store", (d, s) => setEntry(d, s, Number(id), open === true),
  open ? "Pintu masuk dibuka untuk order baru." : "Pintu masuk ditutup. Pelanggan yang sudah di dalam tetap berjalan sampai selesai.");

export const stopJourneyAction = async (id: number) => guarded("store", (d, s) => stopAll(d, s, Number(id)), (n) => `Journey dihentikan. ${n} pelanggan dikeluarkan.`);
export const deleteJourneyAction = async (id: number) => guarded("store", (d, s) => deleteJourney(d, s, Number(id)), "Journey dihapus.");
export const setSendingAction = async (on: boolean) => guarded("store", (d, s) => setSending(d, s, on === true), on ? "Kiriman journey diaktifkan." : "Semua kiriman journey dihentikan.");
export const saveControlsAction = async (input: unknown) => guarded("store", (d, s) => saveControls(d, s, input), "Pengaturan disimpan.");

/** Perintah siap tempel di Supabase. Berisi rahasia, jadi hanya dikirim saat diminta. */
export const scheduleSqlAction = async () => guarded("store", async (d, s) => `create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule('journey-${s}', '* * * * *', $$
  select net.http_post(
    url := 'https://${currentStore().label}/api/journey/tick',
    headers := '{"Content-Type": "application/json", "x-journey-secret": "${await tickSecret(d, s)}"}'::jsonb,
    body := '{}'::jsonb,
    timeout_milliseconds := 55000
  );
$$);`, "Perintah siap disalin.");

export const finishTaskAction = async (id: number) => guarded("orders", (d, s, email) => finishTask(d, s, Number(id), email), "Tugas ditandai selesai.");
