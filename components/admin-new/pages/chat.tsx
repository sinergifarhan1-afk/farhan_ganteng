import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin/session";
import { can } from "@/lib/admin/roles";
import { db } from "@/lib/db/server";
import { getSettings } from "@/lib/settings";
import { currentStore } from "@/lib/store/site";
import { ChatInbox } from "@/components/admin-new/chat-inbox";

export default async function ChatPage() {
  await connection();
  const me = await requireAdmin("chat");
  const s = await getSettings(db(), currentStore());
  return (
    <>
      <div><h1 className="h1">Chat</h1><p className="sub">Pesan dari pembeli di toko dan komentar Live di website. Diperbarui otomatis tiap 3 detik selama halaman ini terbuka.</p></div>
      <ChatInbox liveOn={can(me.role, "live")} liveWeb={String(s.live_chat) === "web"} />
    </>
  );
}
