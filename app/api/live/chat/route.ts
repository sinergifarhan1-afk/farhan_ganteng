import { connection } from "next/server";
import { liveCtx } from "@/lib/live/deps";
import { getChat, postChat } from "@/lib/live/http";

export async function GET(req: Request) {
  await connection();
  return getChat(req, liveCtx());
}

export async function POST(req: Request) {
  await connection();
  return postChat(req, liveCtx());
}
