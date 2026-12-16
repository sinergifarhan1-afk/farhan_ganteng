import { liveCtx } from "@/lib/live/deps";
import { postViewer } from "@/lib/live/http";

export async function POST(req: Request) {
  return postViewer(req, liveCtx());
}
