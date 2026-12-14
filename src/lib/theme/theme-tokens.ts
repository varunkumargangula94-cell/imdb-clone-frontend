export type ThemeMode = "dark" | "light" | "high-contrast" | "auto";
export type ResolvedTheme = "dark" | "light" | "high-contrast";

export interface ThemeChunkTokens {
  name: ResolvedTheme;
  bgPrimary: string;
  bgSecondary: string;
  accent: string;
  textPrimary: string;
}

export async function loadThemeChunk(
  theme: ResolvedTheme
): Promise<ThemeChunkTokens> {
  if (typeof document !== "undefined" && theme === "high-contrast") {
    const existing = document.getElementById("theme-chunk-hc");
    if (!existing) {
      const link = document.createElement("link");
      link.id = "theme-chunk-hc";
      link.rel = "stylesheet";
      link.href = "/themes/high-contrast.css";
      document.head.appendChild(link);
    }
  }

  const map: Record<ResolvedTheme, ThemeChunkTokens> = {
    dark: {
      name: "dark",
      bgPrimary: "#050507",
      bgSecondary: "#111116",
      accent: "#eab308",
      textPrimary: "#f4f4f5",
    },
    light: {
      name: "light",
      bgPrimary: "#f8fafc",
      bgSecondary: "#ffffff",
      accent: "#ca8a04",
      textPrimary: "#0f172a",
    },
    "high-contrast": {
      name: "high-contrast",
      bgPrimary: "#000000",
      bgSecondary: "#0a0a0a",
      accent: "#ffea00",
      textPrimary: "#ffffff",
    },
  };

  return map[theme];
}
