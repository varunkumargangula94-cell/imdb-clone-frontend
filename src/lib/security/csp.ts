export function generateNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function buildContentSecurityPolicy(nonce: string, isDev = false): string {
  const scriptSrc = [
    "'self'",
    `'nonce-${nonce}'`,
    "'strict-dynamic'",
    ...(isDev ? ["'unsafe-eval'"] : []),
  ].join(" ");

  // Enforce nonce on <style> elements via style-src-elem while allowing inline style="" attributes
  // used by Framer Motion and @tanstack/react-virtual via style-src-attr.
  const styleSrc = "'self' 'unsafe-inline'";
  const styleSrcElem = `'self' 'nonce-${nonce}'`;
  const styleSrcAttr = "'unsafe-inline'";

  const directives = [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    `style-src ${styleSrc}`,
    `style-src-elem ${styleSrcElem}`,
    `style-src-attr ${styleSrcAttr}`,
    "img-src 'self' data: blob: https://images.unsplash.com https://image.tmdb.org https://m.media-amazon.com https://i.ytimg.com",
    "media-src 'self' blob: https://commondatastorage.googleapis.com https://storage.googleapis.com",
    "frame-src 'self' https://www.youtube-nocookie.com https://www.youtube.com https://player.vimeo.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    "connect-src 'self' https://api.themoviedb.org https://www.omdbapi.com https://images.unsplash.com ws: wss:",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
  ];

  return directives.join("; ");
}
