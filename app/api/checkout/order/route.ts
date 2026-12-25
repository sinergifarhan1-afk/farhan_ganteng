import { after, connection } from "next/server";
import { httpCtx } from "@/lib/checkout/deps";
import { order } from "@/lib/checkout/http";
import { linkAfterOrder } from "@/lib/journey/http";
import { currentStore } from "@/lib/store/site";

export async function POST(req: Request) {
  await connection();
  const ctx = httpCtx();
  const res = await order(req, ctx);
  const site = currentStore();
  return site.journeys ? linkAfterOrder(req, res, () => ({ db: ctx.db, store: site.id }), after) : res;
}
