import { connection } from "next/server";
import { db } from "@/lib/db/server";
import { inboxHttp, reportHttp } from "@/lib/journey/http";
import { currentStore } from "@/lib/store/site";

export async function GET(req: Request) {
  await connection();
  const site = currentStore();
  return site.journeys ? inboxHttp(req, { db: db(), store: site.id }) : new Response(null, { status: 404 });
}

export async function POST(req: Request) {
  await connection();
  const site = currentStore();
  return site.journeys ? reportHttp(req, { db: db(), store: site.id }) : new Response(null, { status: 404 });
}
