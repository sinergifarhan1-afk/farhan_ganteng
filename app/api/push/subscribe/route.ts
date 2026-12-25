import { connection } from "next/server";
import { db } from "@/lib/db/server";
import { pushSubscribe } from "@/lib/push/http";
import { currentStore } from "@/lib/store/site";

export async function POST(req: Request) {
  await connection();
  if (!currentStore().popups) return new Response(null, { status: 404 });
  return pushSubscribe(req, { db: db(), site: currentStore().id });
}
