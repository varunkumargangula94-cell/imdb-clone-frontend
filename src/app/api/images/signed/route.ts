import { type NextRequest } from "next/server";
import { verifyImageSignature } from "@/lib/security/image-signing";

export const runtime = "edge";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const src = searchParams.get("src") || "";
  const w = Number(searchParams.get("w") || "800");
  const q = Number(searchParams.get("q") || "80");
  const sig = searchParams.get("sig") || "";

  const valid = await verifyImageSignature({ src, w, q, sig });
  if (!valid) {
    return new Response(JSON.stringify({ error: "Invalid or expired image signature" }), {
      status: 403,
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    const targetUrl = new URL(src);
    if (targetUrl.hostname === "images.unsplash.com") {
      targetUrl.searchParams.set("w", String(Math.min(2000, Math.max(120, w))));
      targetUrl.searchParams.set("q", String(Math.min(95, Math.max(40, q))));
      targetUrl.searchParams.set("auto", "format");
      targetUrl.searchParams.set("fit", "crop");
    }

    const upstream = await fetch(targetUrl.toString(), {
      headers: {
        Accept: request.headers.get("accept") || "image/avif,image/webp,image/*,*/*",
      },
    });

    if (!upstream.ok) {
      return Response.redirect(targetUrl.toString(), 302);
    }

    const headers = new Headers();
    headers.set("Content-Type", upstream.headers.get("content-type") || "image/jpeg");
    headers.set(
      "Cache-Control",
      "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800"
    );
    headers.set("X-Image-Optimization", "edge-signed-v1");

    return new Response(upstream.body, {
      status: 200,
      headers,
    });
  } catch {
    return new Response(JSON.stringify({ error: "Upstream image unavailable" }), {
      status: 502,
      headers: { "Content-Type": "application/json" },
    });
  }
}
