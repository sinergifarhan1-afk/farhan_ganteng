import { connection } from "next/server";
import { akunCtx } from "@/lib/customer/deps";
import { loginHandler } from "@/lib/customer/http";

export async function POST(req: Request) {
  await connection();
  return loginHandler(req, await akunCtx());
}
