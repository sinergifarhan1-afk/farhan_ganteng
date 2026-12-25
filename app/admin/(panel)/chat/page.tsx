import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin/session";
import { can } from "@/lib/admin/roles";
import { db } from "@/lib/db/server";
import { getSettings } from "@/lib/settings";
import { currentStore } from "@/lib/store/site";
import { ChatInbox } from "@/components/admin/chat-inbox";
import NewPage from "@/components/admin-new/pages/chat";

export default async function ChatPage() {
  if (currentStore().newAdmin) return <NewPage />;
  await connection();
  const me = await requireAdmin("chat");
  const s = await getSettings(db(), currentStore());
  return (
    <div>
      <h1 className="h1">Chat</h1>
      <p className="mb-4 max-w-3xl text-sm text-zinc-600">
        Pesan dari pembeli di toko (tombol <strong>Chat</strong>) dan komentar Live di website. Diperbarui otomatis tiap ±3 detik selama halaman ini terbuka.
      </p>
      <ChatInbox liveOn={can(me.role, "live")} liveWeb={String(s.live_chat) === "web"} />
    </div>
  );
}
