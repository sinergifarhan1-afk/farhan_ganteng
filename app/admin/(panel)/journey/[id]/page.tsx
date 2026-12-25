import { notFound } from "next/navigation";
import { connection } from "next/server";
import { JourneyEditor } from "@/components/admin/journey-editor";
import { requireAdmin } from "@/lib/admin/session";
import { db } from "@/lib/db/server";
import { ensureJourneyTables } from "@/lib/journey/schema";
import { listJourneys, results } from "@/lib/journey/store";
import { currentStore } from "@/lib/store/site";

export default async function JourneyDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  await requireAdmin("store");
  const site = currentStore();
  const id = Number((await params).id);
  if (!site.journeys || !Number.isSafeInteger(id) || id < 1) notFound();
  const conn = db();
  await ensureJourneyTables(conn);
  const [row] = await listJourneys(conn, site.id, id);
  if (!row) notFound();
  return <div className="popup-admin"><JourneyEditor key={row.id} row={row} results={await results(conn, site.id, id)} /></div>;
}
