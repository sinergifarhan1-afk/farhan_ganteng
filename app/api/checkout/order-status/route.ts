import { connection } from "next/server";
import { httpCtx } from "@/lib/checkout/deps";
import { status } from "@/lib/checkout/http";

export async function GET(req: Request) {
  await connection();
  return status(req, httpCtx());
}
