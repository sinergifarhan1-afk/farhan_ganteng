import { connection } from "next/server";
import { akunCtx } from "@/lib/customer/deps";
import { setupHandler } from "@/lib/customer/http";

export async function POST(req: Request) {
  await connection();
  return setupHandler(req, await akunCtx());
}
