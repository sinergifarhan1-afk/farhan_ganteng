import { connection } from "next/server";
import { liveCtx } from "@/lib/live/deps";
import { getStatus } from "@/lib/live/http";

export async function GET(req: Request) {
  await connection();
  return getStatus(req, liveCtx());
}
