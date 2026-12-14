import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { invalidateServerCacheTag } from "@/lib/cache/server-cache";

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as {
    path?: string;
    tag?: string;
  };

  const revalidated: string[] = [];
  if (body.tag) {
    invalidateServerCacheTag(body.tag);
    revalidateTag(body.tag);
    revalidated.push(`tag:${body.tag}`);
  }
  if (body.path) {
    revalidatePath(body.path);
    revalidated.push(`path:${body.path}`);
  }
  if (revalidated.length === 0) {
    revalidateTag("actors");
    revalidatePath("/actor/1");
    revalidated.push("tag:actors", "path:/actor/1");
  }

  return NextResponse.json({
    revalidated,
    timestamp: Date.now(),
  });
}
