"use server";
import { z } from "zod";

import { importTiktokReviews, type ReviewImportResult, type TiktokReviewRow } from "@/lib/admin/review-import";
import { randomUUID } from "node:crypto";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { ZodError } from "zod";
import { db } from "@/lib/db/server";
import { requireAdmin } from "@/lib/admin/session";
import { can, ROLE_LABEL, type Perm, type Role } from "@/lib/admin/roles";
import { listAccounts, removeAccount, saveAccount } from "@/lib/admin/accounts";
import { createLoginUser } from "@/lib/admin/login-user";
import { deleteProducts, saveProduct, type ProductInput } from "@/lib/admin/products";
import { saveSettings, type SettingsInput } from "@/lib/admin/settings";
import { getCheckoutSettings, saveCheckoutSettings, type CheckoutSettingsInput } from "@/lib/checkout/config";
import { scsRow, sendToScs } from "@/lib/scs/push";
import { checkoutDeps } from "@/lib/checkout/deps";
import { activeChannels, activeLabels, type ActiveInfo } from "@/lib/checkout/active-methods";
import { midtrans } from "@/lib/checkout/midtrans";
import { loadCheckoutSecrets } from "@/lib/checkout/secrets";
import { saveSecrets, type SecretKey, type StoredSecrets } from "@/lib/checkout/secrets";
import { setShipping, shipLincah, syncMidtrans, trackLincah } from "@/lib/admin/orders";
import { setLeadContacted } from "@/lib/checkout/leads";
import { followupMessage, markFollowup } from "@/lib/customer/followup";
import { followupDeps } from "@/lib/customer/deps";
import { pinProduct, saveLiveSession, setLiveFlash } from "@/lib/admin/live";
import { deletePixel, savePixel } from "@/lib/meta/pixels";
import { deleteTiktokPixel, saveTiktokPixel } from "@/lib/track/tiktok-pixels";
import { adminFeed, blockAuthor, clearChat, deleteComment, hostReply } from "@/lib/live/chat";
import { chatDeps } from "@/lib/live/deps";
import { adminMessages, adminReply, adminThreads, ChatError, type ChatMessage, type ThreadSummary } from "@/lib/chat/store";
import { deleteCategory, saveCategory } from "@/lib/admin/categories";
import { deleteRoutine, saveRoutine } from "@/lib/admin/routines";
import { deleteReview, saveReview } from "@/lib/admin/reviews";
import { previewImport, runImport } from "@/lib/admin/import";
import { downloadPendingImages } from "@/lib/catalog/images";
import { importStats } from "@/lib/catalog/stats";
import { CatalogError } from "@/lib/catalog/builder";
import { uploadPublic } from "@/lib/storage";
import { supabaseSession } from "@/lib/supabase/server";
import { STORE_TAG } from "@/lib/store/cached";
import { BRANDS, currentStore, isBrand } from "@/lib/store/site";

export type Result<T = undefined> = { ok: true; data?: T; message?: string } | { ok: false; error: string };

function fail(e: unknown): { ok: false; error: string } {
  if (e instanceof ZodError) return { ok: false, error: e.issues.map((i) => `${i.path.join(".") || "Form"}: ${i.message}`).join("; ") };
  if (e instanceof Error) return { ok: false, error: e.message };
  return { ok: false, error: "Terjadi kesalahan." };
}

/** Jalankan aksi admin: cek role punya hak `perm`, jalankan, segarkan cache toko. */
async function run<T>(perm: Perm, fn: () => Promise<T>, message?: string): Promise<Result<T>> {
  try {
    await requireAdmin(perm);
    const data = await fn();
    updateTag(STORE_TAG); // toko langsung menampilkan perubahan
    return { ok: true, data, message };
  } catch (e) {
    return fail(e);
  }
}

const files = async (list: File[]) => Promise.all(list.map(async (f) => ({ name: f.name, data: new Uint8Array(await f.arrayBuffer()) })));

export const saveProductAction = async (input: ProductInput) => run("catalog", () => saveProduct(db(), input), "Produk disimpan.");
export const deleteProductsAction = async (ids: number[]) => run("catalog", () => deleteProducts(db(), ids), "Produk dihapus.");
export const saveSettingsAction = async (input: SettingsInput) => run("store", () => saveSettings(db(), input, currentStore()), "Pengaturan disimpan.");
export const saveCheckoutSettingsAction = async (input: CheckoutSettingsInput) => run("checkout", () => saveCheckoutSettings(db(), input), "Pengaturan checkout disimpan.");
export const saveSecretsAction = async (input: StoredSecrets, clear: SecretKey[]) => run("checkout", () => saveSecrets(db(), input, clear), "Kunci API disimpan.");
export const saveLiveSessionAction = async (rows: Parameters<typeof saveLiveSession>[1], pin: number) =>
  run("live", async () => { const n = await saveLiveSession(db(), rows, pin); return `Disimpan. ${n} produk tampil di keranjang Live.`; });
/** Follow up akses akun: pesan WhatsApp siap kirim (wa.me) + tandai sudah dihubungi. */
export const followupAction = async (orderId: number) =>
  run("orders", async () => followupMessage(await followupDeps(), z.number().int().positive().parse(orderId)));
export const markFollowupAction = async (orderId: number, sent: boolean) =>
  run("orders", () => markFollowup(db(), z.number().int().positive().parse(orderId), !!sent), sent ? "Ditandai sudah dihubungi." : "Dikembalikan ke belum dihubungi.");
export const pinLiveAction = async (id: number) => run("live", () => pinProduct(db(), id), "Produk ditampilkan di layar live.");
export const liveFlashAction = async (price: number, minutes: number) =>
  run("live", () => setLiveFlash(db(), { price, minutes }), price ? "Flash sale Live dimulai." : "Flash sale Live dihentikan.");

type ChatOp = { op: "list" } | { op: "reply"; text: string } | { op: "delete" | "block"; id: number } | { op: "clear" };

/** Panel komentar Sesi Live (dipanggil tiap 4 detik): tanpa menyegarkan cache toko. */
export async function liveChatAction(input: ChatOp): Promise<Result<Awaited<ReturnType<typeof adminFeed>>>> {
  try {
    await requireAdmin("live");
    const d = await chatDeps(db());
    if (input.op === "reply") await hostReply(d, input.text);
    else if (input.op === "delete") await deleteComment(d, Number(input.id));
    else if (input.op === "block") await blockAuthor(d, Number(input.id));
    else if (input.op === "clear") await clearChat(d);
    return { ok: true, data: await adminFeed(d) };
  } catch (e) {
    return fail(e);
  }
}
export type InboxOp = { op: "threads" } | { op: "messages"; thread: number; after: number } | { op: "reply"; thread: number; text: string };
/** Chat pembeli: daftar percakapan, pesan satu percakapan, dan balasan admin. Dipanggil berkala (~3 detik). */
export async function chatInboxAction(input: InboxOp): Promise<Result<{ threads?: ThreadSummary[]; messages?: ChatMessage[] }>> {
  try {
    const me = await requireAdmin("chat");
    const conn = db();
    if (input.op === "threads") return { ok: true, data: { threads: await adminThreads(conn) } };
    if (input.op === "messages") return { ok: true, data: { messages: await adminMessages(conn, Number(input.thread), Number(input.after) || 0) } };
    if (input.op === "reply") return { ok: true, data: { messages: [await adminReply(conn, Number(input.thread), input.text, me.email)] } };
    return { ok: false, error: "Permintaan tidak dikenal." };
  } catch (e) {
    return e instanceof ChatError ? { ok: false, error: e.message } : fail(e);
  }
}
/** Baca ulang metode pembayaran yang aktif di akun Midtrans (Snap Preferences) sekarang juga. */
export async function refreshMidtransChannelsAction(): Promise<Result<ActiveInfo>> {
  try {
    await requireAdmin("checkout");
    const conn = db();
    const keys = (await loadCheckoutSecrets(conn)).midtrans;
    if (!keys.serverKey) return { ok: false, error: "Midtrans Server Key belum diisi." };
    const now = new Date();
    const channels = (await activeChannels(conn, midtrans({ serverKey: keys.serverKey, production: keys.production, siteUrl: "" }), now, true)) ?? [];
    return { ok: true, data: { labels: activeLabels(channels), at: now.toISOString() }, message: "Metode pembayaran diperbarui dari Midtrans." };
  } catch (e) {
    return fail(e);
  }
}
export const savePixelAction = async (input: Parameters<typeof savePixel>[1]) => run("checkout", () => savePixel(db(), input, currentStore()), "Pixel disimpan.");
export const deletePixelAction = async (key: string) => run("checkout", () => deletePixel(db(), key, currentStore()), "Pixel dihapus.");
export const saveTiktokPixelAction = async (input: Parameters<typeof saveTiktokPixel>[1]) => run("checkout", () => saveTiktokPixel(db(), input, currentStore()), "Pixel TikTok disimpan.");
export const deleteTiktokPixelAction = async (key: string) => run("checkout", () => deleteTiktokPixel(db(), key, currentStore()), "Pixel TikTok dihapus.");
export const setShippingAction = async (id: number, input: Parameters<typeof setShipping>[2]) => run("orders", () => setShipping(db(), id, input), "Pengiriman disimpan.");
export const setLeadContactedAction = async (id: number, contacted: boolean) =>
  run("leads", () => setLeadContacted(db(), id, contacted), contacted ? "Ditandai sudah dihubungi." : "Ditandai belum dihubungi.");
export const syncMidtransAction = async (id: number) => run("orders", async () => syncMidtrans(await checkoutDeps(), id));
export const shipLincahAction = async (id: number) => run("orders", async () => shipLincah(await checkoutDeps(), id));
export const trackLincahAction = async (id: number) => run("orders", async () => trackLincah(await checkoutDeps(), id));
/** Kirim satu order ke SCS dari halaman order (juga saat pengiriman otomatis masih mati). */
export const sendScsAction = async (id: number) => run("orders", async () => {
  const conn = db();
  const site = currentStore();
  const [settings, secrets] = await Promise.all([getCheckoutSettings(conn), loadCheckoutSecrets(conn)]);
  if (!secrets.scsKey) throw new Error("Kunci SCS (SCS_API_KEY) belum diisi di Vercel.");
  const state = await sendToScs({ db: conn, now: () => new Date(), apiKey: secrets.scsKey, since: settings.scs_since, site }, id, true);
  if (state === "sent") return "Order terkirim ke SCS.";
  const row = await scsRow(conn, id);
  if (row?.state === "sent") return "Order ini sudah terkirim ke SCS.";
  throw new Error(row?.error || "Order belum bisa dikirim: harus COD atau sudah lunas, dan tidak sedang dikirim.");
});
export const saveCategoryAction = async (input: Parameters<typeof saveCategory>[1]) => run("catalog", () => saveCategory(db(), input), "Kategori disimpan.");
export const deleteCategoryAction = async (id: number) => run("catalog", () => deleteCategory(db(), id).then(() => undefined), "Kategori dihapus.");
export const saveRoutineAction = async (input: Parameters<typeof saveRoutine>[1]) => run("catalog", () => saveRoutine(db(), input), "Rutinitas disimpan.");
export const deleteRoutineAction = async (id: number) => run("catalog", () => deleteRoutine(db(), id).then(() => undefined), "Rutinitas dihapus.");
export const saveReviewAction = async (input: Parameters<typeof saveReview>[1]) => run("reviews", () => saveReview(db(), input), "Ulasan disimpan.");
export const deleteReviewAction = async (id: number) => run("reviews", () => deleteReview(db(), id).then(() => undefined), "Ulasan dihapus.");

const IMAGE_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/** Unggah satu gambar (produk, banner, logo, ulasan). Mengembalikan path di bucket. */
export async function uploadImageAction(form: FormData): Promise<Result<string>> {
  try {
    const { role } = await requireAdmin();
    if (!(["catalog", "store", "reviews"] as const).some((p) => can(role, p))) throw new Error("Akun Anda tidak punya akses untuk tindakan ini.");
    const file = form.get("file");
    const folder = String(form.get("folder") ?? "uploads").replace(/[^a-z0-9-]/g, "") || "uploads";
    if (!(file instanceof File)) throw new Error("Pilih file gambar.");
    const ext = IMAGE_TYPES[file.type];
    if (!ext) throw new Error("Format gambar harus JPG, PNG, atau WebP.");
    if (file.size > 5 * 1024 * 1024) throw new Error("Ukuran gambar maksimal 5 MB.");
    const path = `${folder}/${randomUUID()}.${ext}`;
    await uploadPublic(path, new Uint8Array(await file.arrayBuffer()), file.type);
    return { ok: true, data: path };
  } catch (e) {
    return fail(e);
  }
}

function xlsxFiles(form: FormData): File[] {
  const list = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (list.some((f) => f.size > 20 * 1024 * 1024)) throw new Error("Ukuran file maksimal 20 MB.");
  return list;
}

export async function previewImportAction(form: FormData): Promise<Result<string>> {
  try {
    await requireAdmin("catalog");
    return { ok: true, data: previewImport(await files(xlsxFiles(form))) };
  } catch (e) {
    return e instanceof CatalogError ? { ok: false, error: e.message } : fail(e);
  }
}

export async function runImportAction(form: FormData): Promise<Result<string>> {
  return run("catalog", async () => {
    const brand = String(form.get("brand") ?? "");
    if (!isBrand(brand)) throw new Error("Pilih brand toko Shopee asal file.");
    const r = await runImport(db(), await files(xlsxFiles(form)), brand);
    const base = `${BRANDS[brand]} selesai: ${r.created} baru, ${r.updated} diperbarui, ${r.drafted} dijadikan draft.`;
    return r.errors.length ? `${base} Gagal: ${r.errors.slice(0, 5).join("; ")}` : base;
  });
}

/** Unduh satu batch foto Shopee. Dipanggil berulang dari halaman impor sampai remaining = 0. */
export async function downloadImagesAction(): Promise<Result<{ done: number; failed: number; remaining: number }>> {
  return run("catalog", () => downloadPendingImages(db(), { upload: uploadPublic, limit: 15 }));
}

export async function importStatsAction(form: FormData): Promise<Result<string>> {
  return run("catalog", async () => {
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) throw new Error("Pilih file CSV dulu.");
    const r = await importStats(db(), await file.text());
    return `${r.matched} produk diperbarui.` + (r.missing.length ? ` ${r.missing.length} kode tidak ditemukan.` : "");
  });
}

/** Satu potong (maks 3000 baris) CSV ulasan TikTok Shop yang sudah dibaca di browser. */
export async function importTiktokReviewsAction(rows: TiktokReviewRow[]): Promise<Result<ReviewImportResult>> {
  return run("reviews", async () => {
    if (!Array.isArray(rows) || rows.length > 3000) throw new Error("Potongan data tidak valid.");
    return importTiktokReviews(db(), rows.map((r) => Object.fromEntries(
      ["rating", "review_text", "review_date", "order_id", "product_id", "sku_id"].map((k) => [k, String(r?.[k] ?? "").slice(0, 4000)]),
    )));
  });
}

/** Tambah/ubah akun staf (khusus superadmin). Password diisi = buat akun login Supabase sekalian. */
export async function saveAccountAction(input: { email: string; role: Role; stores?: string[] | null; password?: string }): Promise<Result<string>> {
  return run("accounts", async () => {
    // Admin yang dibatasi ke toko tertentu hanya boleh memberi akses ke toko yang ia pegang.
    const { email: me } = await requireAdmin("accounts");
    const mine = (await listAccounts(db(), process.env.ADMIN_EMAILS)).find((a) => a.email === me.toLowerCase())?.stores;
    if (mine?.length && (!input.stores?.length || input.stores.some((s) => !mine.includes(s)))) throw new Error("Anda hanya bisa memberi akses ke toko yang Anda pegang.");
    const email = await saveAccount(db(), input, process.env.ADMIN_EMAILS);
    if (!input.password) return `Role ${ROLE_LABEL[input.role]} disimpan untuk ${email}. Pastikan akun loginnya sudah ada di Supabase.`;
    const r = await createLoginUser(email, input.password, {
      url: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
      serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
    });
    return r === "created"
      ? `Akun ${email} dibuat sebagai ${ROLE_LABEL[input.role]}. Beri tahu password awalnya ke staf secara langsung.`
      : `${email} sudah punya akun login; role diubah menjadi ${ROLE_LABEL[input.role]}, password tidak diubah.`;
  });
}

export async function removeAccountAction(email: string): Promise<Result<string>> {
  try {
    const { email: me } = await requireAdmin("accounts");
    await removeAccount(db(), email, process.env.ADMIN_EMAILS, me);
    return { ok: true, message: `Akses admin ${email} dicabut.` };
  } catch (e) {
    return fail(e);
  }
}

export async function logoutAction() {
  await (await supabaseSession()).auth.signOut();
  redirect("/admin/login");
}
