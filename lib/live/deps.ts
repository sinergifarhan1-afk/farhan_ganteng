import "server-only";
import { db } from "@/lib/db/server";
import { getSettings } from "@/lib/settings";
import { storedSecrets } from "@/lib/checkout/secrets";
import type { Db } from "@/lib/db/sql";
import type { ChatDeps } from "./chat";
import type { LiveCtx } from "./http";
import { liveSalt } from "./store";
import { currentStore } from "@/lib/store/site";
import { liveStatus, pinnedFlash, pinnedSlug, type LiveStatus } from "./youtube";

/** Kunci YouTube: Vercel (env) menang, selain itu isian admin. */
export async function youtubeKey(conn: Db): Promise<string> {
  return (process.env.YOUTUBE_API_KEY ?? "").trim() || ((await storedSecrets(conn)).YOUTUBE_API_KEY ?? "");
}

export async function currentLiveStatus(conn: Db, force = false): Promise<LiveStatus> {
  const s = await getSettings(conn, currentStore());
  if (String(s.live_source) !== "youtube") return { live: false, video_id: "", title: "" };
  return liveStatus({ db: conn, key: await youtubeKey(conn), channel: String(s.yt_channel ?? ""), force });
}

export async function chatDeps(conn: Db = db()): Promise<ChatDeps> {
  const s = await getSettings(conn, currentStore());
  return {
    db: conn,
    now: () => new Date(),
    settings: { live_chat: s.live_chat, chat_badwords: s.chat_badwords, store_name: s.store_name },
    session: async () => (await currentLiveStatus(conn)).video_id,
    pinned: () => pinnedSlug(conn),
    flash: () => pinnedFlash(conn),
  };
}

export const liveCtx = (): LiveCtx => {
  const conn = db();
  return { db: conn, chat: () => chatDeps(conn), status: () => currentLiveStatus(conn), salt: () => liveSalt(conn) };
};
