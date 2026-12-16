import { connection } from "next/server";
import { liveCtx } from "@/lib/live/deps";
import { postViewer } from "@/lib/live/http";

export async function POST(req: Request) {
  await connection();
  return postViewer(req, liveCtx());
}
