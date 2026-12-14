const DEFAULT_SIGNING_SECRET =
  process.env.IMAGE_SIGNING_SECRET || "moviedb-edge-image-signing-key-v1";

const ALLOWED_IMAGE_HOSTS = new Set([
  "images.unsplash.com",
  "image.tmdb.org",
  "m.media-amazon.com",
]);

function toHex(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let out = "";
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, "0");
  }
  return out;
}

async function computeHmacHex(payload: string, secret = DEFAULT_SIGNING_SECRET): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(payload));
  return toHex(sig).slice(0, 32);
}

export function isAllowedImageUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "https:" && ALLOWED_IMAGE_HOSTS.has(parsed.hostname);
  } catch {
    return false;
  }
}

export async function signImageParams(params: {
  src: string;
  w?: number;
  q?: number;
}): Promise<string> {
  const w = params.w ?? 800;
  const q = params.q ?? 80;
  const payload = `${params.src}|w=${w}|q=${q}`;
  return computeHmacHex(payload);
}

export async function verifyImageSignature(params: {
  src: string;
  w: number;
  q: number;
  sig: string;
}): Promise<boolean> {
  if (!params.sig || !isAllowedImageUrl(params.src)) return false;
  const expected = await signImageParams({
    src: params.src,
    w: params.w,
    q: params.q,
  });
  if (expected.length !== params.sig.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) {
    diff |= expected.charCodeAt(i) ^ params.sig.charCodeAt(i);
  }
  return diff === 0;
}

export async function buildSignedImageUrl(
  src: string,
  options: { w?: number; q?: number } = {}
): Promise<string> {
  const w = options.w ?? 800;
  const q = options.q ?? 80;
  const sig = await signImageParams({ src, w, q });
  const qs = new URLSearchParams({
    src,
    w: String(w),
    q: String(q),
    sig,
  });
  return `/api/images/signed?${qs.toString()}`;
}
