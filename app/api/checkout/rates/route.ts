import { connection } from "next/server";
import { httpCtx } from "@/lib/checkout/deps";
import { rates } from "@/lib/checkout/http";

export async function POST(req: Request) {
  await connection();
  return rates(req, httpCtx());
}
