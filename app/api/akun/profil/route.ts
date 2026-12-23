import { connection } from "next/server";
import { akunCtx } from "@/lib/customer/deps";
import { profileHandler } from "@/lib/customer/http";

export async function POST(req: Request) {
  await connection();
  return profileHandler(req, await akunCtx());
}
