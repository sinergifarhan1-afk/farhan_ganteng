"use server";
import { updateTag } from "next/cache";
import { ZodError } from "zod";
import type { Result } from "./actions";
import { requireAdmin } from "@/lib/admin/session";
import { db } from "@/lib/db/server";
import { deletePopup, savePopup, setPopupsOn, togglePopup, type PopupInput } from "@/lib/push/popup";
import { buildPayload, createMessage, parseMessage, sendBatch, webPushTransport, type MessageInput, type MessageRow } from "@/lib/push/send";
import { parseSubscription } from "@/lib/push/subscriptions";
import { STORE_TAG } from "@/lib/store/cached";
import { mediaUrl } from "@/lib/store/media";
import { currentStore } from "@/lib/store/site";

async function guarded<T>(fn: (email: string) => Promise<T>, message?: string): Promise<Result<T>> {
  try {
    const { email } = await requireAdmin("store");
    if (!currentStore().popups) throw new Error("Pop-up dan notifikasi tidak tersedia di toko ini.");
    return { ok: true, data: await fn(email), message };
  } catch (e) {
    if (e instanceof ZodError) return { ok: false, error: e.issues.map((i) => i.message).join(". ") };
    return { ok: false, error: e instanceof Error ? e.message : "Terjadi kesalahan." };
  }
}

const transport = () => webPushTransport(db(), currentStore().id, `https://${currentStore().label}`);

export const savePopupAction = async (id: number | null, input: PopupInput) => guarded(async () => {
  await savePopup(db(), currentStore().id, id === null ? null : Number(id), input);
  updateTag(STORE_TAG);
}, input.enabled ? "Pop-up disimpan." : "Pop-up disimpan dalam keadaan mati.");

export const togglePopupAction = async (id: number, enabled: boolean) => guarded(async () => {
  await togglePopup(db(), currentStore().id, Number(id), enabled === true);
  updateTag(STORE_TAG);
}, enabled ? "Pop-up diaktifkan." : "Pop-up dimatikan.");

export const setPopupsOnAction = async (on: boolean) => guarded(async () => {
  await setPopupsOn(db(), currentStore().id, on === true);
  updateTag(STORE_TAG);
}, on ? "Pop-up di toko diaktifkan. Status tiap pop-up kembali seperti sebelumnya." : "Semua pop-up di toko dimatikan.");

export const deletePopupAction = async (id: number) => guarded(async () => {
  await deletePopup(db(), currentStore().id, Number(id));
  updateTag(STORE_TAG);
}, "Pop-up dihapus.");

export const createPushAction = async (input: MessageInput): Promise<Result<MessageRow>> => guarded((email) => createMessage(db(), currentStore().id, input, email));

export const sendPushBatchAction = async (id: number): Promise<Result<MessageRow>> => guarded(async () => sendBatch(db(), currentStore().id, Number(id), await transport(), mediaUrl));

/** Kirim ke browser admin sendiri. Langganannya tidak disimpan, jadi tidak ikut terhitung sebagai pelanggan. */
export const testPushAction = async (input: MessageInput, subscription: unknown) => guarded(async () => {
  const target = parseSubscription(subscription);
  if (!target) throw new Error("Browser ini memakai layanan notifikasi yang tidak didukung. Coba dengan Chrome, Edge, atau Firefox.");
  const status = await (await transport())(target, buildPayload(parseMessage(input), "rgt-tes", mediaUrl));
  if (status < 200 || status >= 300) throw new Error(`Layanan notifikasi menolak kiriman (kode ${status}). Coba lagi sebentar.`);
}, "Notifikasi tes dikirim ke browser ini. Bila tidak muncul, cek izin notifikasi di pengaturan perangkat.");
