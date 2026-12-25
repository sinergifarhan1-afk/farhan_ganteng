import { notFound } from "next/navigation";
import { connection } from "next/server";
import { JourneyList } from "@/components/admin/journey-list";
import { requireAdmin } from "@/lib/admin/session";
import { db } from "@/lib/db/server";
import { ensureJourneyTables } from "@/lib/journey/schema";
import { getControls, listJourneys } from "@/lib/journey/store";
import { popupsOn } from "@/lib/push/popup";
import { currentStore } from "@/lib/store/site";

export default async function JourneyPage() {
  await connection();
  await requireAdmin("store");
  const site = currentStore();
  if (!site.journeys) notFound();
  const conn = db();
  await ensureJourneyTables(conn);
  const controls = await getControls(conn, site.id);
  const rows = await listJourneys(conn, site.id);
  const popups = await popupsOn(conn, site.id);
  const last = controls.last_tick_at ? new Date(controls.last_tick_at) : null;
  return (
    <div className="popup-admin">
      <div><h1 className="h1">Journey</h1><p className="sub">Rangkaian pesan otomatis setelah pelanggan memesan di {site.label}: kapan menunggu, apa yang dicek, dan lewat mana pesannya dikirim.</p></div>
      <JourneyList rows={rows.map(({ id, name, live_version, entry_open, changed, active, done, exited }) => ({ id, name, live_version, entry_open, changed, active, done, exited }))}
        controls={controls} popupsOn={popups} late={!last || new Date().getTime() - last.getTime() > 5 * 60_000}
        lastRun={last ? last.toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" }) : null} />
    </div>
  );
}
