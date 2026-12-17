import { after, connection } from "next/server";
import { db } from "@/lib/db/server";
import { trackHandler } from "@/lib/track/http";
import { currentStore } from "@/lib/store/site";

export async function POST(req: Request) {
  await connection();
  return trackHandler(req, { db: db(), site: currentStore().id, later: (fn) => after(fn) });
}
