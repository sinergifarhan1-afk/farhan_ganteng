import { connection } from "next/server";
import { akunCtx } from "@/lib/customer/deps";
import { logoutHandler } from "@/lib/customer/http";

export async function POST(req: Request) {
  await connection();
  return logoutHandler(req, await akunCtx());
}
