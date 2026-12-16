import { connection } from "next/server";
import { httpCtx } from "@/lib/checkout/deps";
import { lincahWebhook } from "@/lib/checkout/http";

export async function POST(req: Request) {
  await connection();
  return lincahWebhook(req, httpCtx());
}
