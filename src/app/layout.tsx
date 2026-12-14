import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { Inter } from "next/font/google";
import "./globals.css";
import { AppProviders } from "@/components/providers/AppProviders";
import { Navbar } from "@/components/layout/Navbar";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth/session";
import type { ResolvedTheme, ThemeMode } from "@/lib/theme/theme-tokens";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "MovieDB — Next-Gen Cinema Explorer",
  description:
    "Explore movies, actors, conflict-resilient watchlists, live community reviews, and cinema telemetry.",
};

function resolveServerTheme(
  cookieMode: string | undefined,
  pathname: string
): { mode: ThemeMode; resolved: ResolvedTheme } {
  const validModes: ThemeMode[] = ["dark", "light", "high-contrast", "auto"];
  const mode: ThemeMode = validModes.includes(cookieMode as ThemeMode)
    ? (cookieMode as ThemeMode)
    : "dark";

  if (pathname.startsWith("/docs")) {
    return { mode, resolved: "light" };
  }
  if (pathname.startsWith("/movie/")) {
    return { mode, resolved: "dark" };
  }
  const resolved: ResolvedTheme = mode === "auto" ? "dark" : mode;
  return { mode, resolved };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const headerStore = await headers();
  const nonce = headerStore.get("x-nonce") || undefined;
  const pathname = headerStore.get("x-pathname") || "/";

  const themeCookie = cookieStore.get("moviedb_theme")?.value;
  const { mode, resolved } = resolveServerTheme(themeCookie, pathname);
  const user = await verifySessionToken(
    cookieStore.get(SESSION_COOKIE_NAME)?.value
  );

  // Nonce-protected pre-paint script resolves "auto" / localStorage before first paint (0 CLS, 0 FOUC)
  const prePaintScript = `(function(){try{var p=location.pathname;if(p.startsWith('/docs')||p.startsWith('/movie/'))return;var m=localStorage.getItem('moviedb_theme_v1')||'${mode}';var t=m==='auto'?(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'):m;if(['dark','light','high-contrast'].indexOf(t)!==-1){var r=document.documentElement;r.classList.remove('dark','light','high-contrast');r.classList.add(t);}}catch(e){}})();`;

  return (
    <html lang="en" className={`${resolved} ${inter.variable}`} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://images.unsplash.com" />
        <script
          nonce={nonce}
          dangerouslySetInnerHTML={{ __html: prePaintScript }}
        />
      </head>
      <body className="min-h-screen font-sans antialiased">
        <AppProviders
          initialThemeMode={mode}
          initialResolvedTheme={resolved}
          initialUser={user}
        >
          <Navbar />
          <div className="min-h-[calc(100vh-4rem)]">{children}</div>
        </AppProviders>
      </body>
    </html>
  );
}
