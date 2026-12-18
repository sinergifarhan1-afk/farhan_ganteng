import { connection } from "next/server";
import { akunCtx } from "@/lib/customer/deps";
import { trackHandler } from "@/lib/customer/http";

export async function GET(req: Request) {
  await connection();
  return trackHandler(req, await akunCtx());
}
