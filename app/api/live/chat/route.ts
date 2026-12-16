import { liveCtx } from "@/lib/live/deps";
import { getChat, postChat } from "@/lib/live/http";

export async function GET(req: Request) {
  return getChat(req, liveCtx());
}

export async function POST(req: Request) {
  return postChat(req, liveCtx());
}
