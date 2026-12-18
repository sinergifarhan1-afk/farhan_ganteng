import { connection } from "next/server";
import { akunCtx } from "@/lib/customer/deps";
import { passwordHandler } from "@/lib/customer/http";

export async function POST(req: Request) {
  await connection();
  return passwordHandler(req, await akunCtx());
}
