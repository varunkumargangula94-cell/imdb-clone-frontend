export const SUPPORTED_LOCALES = ["en", "es", "fr", "hi", "ja"] as const;
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

export interface Dictionary {
  localeLabel: string;
  born: string;
  placeOfBirth: string;
  movies: string;
  titles: string;
  avgRating: string;
  totalAwards: string;
  biography: string;
  awardsAndNominations: string;
  socialMedia: string;
  similarActors: string;
  filmographyExplorer: string;
  filterYear: string;
  filterGenre: string;
  filterRole: string;
  allYears: string;
  allGenres: string;
  allRoles: string;
  searchCredits: string;
  sortBy: string;
  sortYearDesc: string;
  sortRatingDesc: string;
  creditsShown: string;
  upcomingProjects: string;
  revalidateProfile: string;
  revalidating: string;
  revalidated: string;
  viewMovie: string;
  languageLabel: string;
}

export const DICTIONARIES: Record<SupportedLocale, Dictionary> = {
  en: {
    localeLabel: "English",
    born: "Born",
    placeOfBirth: "Place of Birth",
    movies: "Movies",
    titles: "titles",
    avgRating: "Average Rating",
    totalAwards: "Awards",
    biography: "Biography",
    awardsAndNominations: "Awards & Nominations",
    socialMedia: "Social & Official Links",
    similarActors: "Similar Actors",
    filmographyExplorer: "Filmography Explorer",
    filterYear: "Decade / Year",
    filterGenre: "Genre",
    filterRole: "Role Type",
    allYears: "All Years",
    allGenres: "All Genres",
    allRoles: "All Roles",
    searchCredits: "Search title or character...",
    sortBy: "Sort",
    sortYearDesc: "Newest First",
    sortRatingDesc: "Highest Rated",
    creditsShown: "credits shown",
    upcomingProjects: "Upcoming Projects",
    revalidateProfile: "Revalidate ISR",
    revalidating: "Revalidating...",
    revalidated: "ISR cache refreshed",
    viewMovie: "View Movie",
    languageLabel: "Language",
  },
  es: {
    localeLabel: "Español",
    born: "Nacimiento",
    placeOfBirth: "Lugar de nacimiento",
    movies: "Películas",
    titles: "títulos",
    avgRating: "Calificación promedio",
    totalAwards: "Premios",
    biography: "Biografía",
    awardsAndNominations: "Premios y Nominaciones",
    socialMedia: "Redes y Enlaces",
    similarActors: "Actores Similares",
    filmographyExplorer: "Explorador de Filmografía",
    filterYear: "Década / Año",
    filterGenre: "Género",
    filterRole: "Tipo de rol",
    allYears: "Todos los años",
    allGenres: "Todos los géneros",
    allRoles: "Todos los roles",
    searchCredits: "Buscar título o personaje...",
    sortBy: "Ordenar",
    sortYearDesc: "Más recientes",
    sortRatingDesc: "Mejor valoradas",
    creditsShown: "créditos mostrados",
    upcomingProjects: "Próximos Proyectos",
    revalidateProfile: "Revalidar ISR",
    revalidating: "Revalidando...",
    revalidated: "Caché ISR actualizada",
    viewMovie: "Ver película",
    languageLabel: "Idioma",
  },
  fr: {
    localeLabel: "Français",
    born: "Né(e) le",
    placeOfBirth: "Lieu de naissance",
    movies: "Films",
    titles: "titres",
    avgRating: "Note moyenne",
    totalAwards: "Prix",
    biography: "Biographie",
    awardsAndNominations: "Prix et Nominations",
    socialMedia: "Réseaux Sociaux",
    similarActors: "Acteurs Similaires",
    filmographyExplorer: "Explorateur de Filmographie",
    filterYear: "Décennie / Année",
    filterGenre: "Genre",
    filterRole: "Rôle",
    allYears: "Toutes les années",
    allGenres: "Tous les genres",
    allRoles: "Tous les rôles",
    searchCredits: "Rechercher titre ou rôle...",
    sortBy: "Trier",
    sortYearDesc: "Plus récents",
    sortRatingDesc: "Mieux notés",
    creditsShown: "crédits affichés",
    upcomingProjects: "Projets à venir",
    revalidateProfile: "Revalider ISR",
    revalidating: "Revalidation...",
    revalidated: "Cache ISR actualisé",
    viewMovie: "Voir le film",
    languageLabel: "Langue",
  },
  hi: {
    localeLabel: "हिन्दी",
    born: "जन्म",
    placeOfBirth: "जन्म स्थान",
    movies: "फ़िल्में",
    titles: "फ़िल्में",
    avgRating: "औसत रेटिंग",
    totalAwards: "पुरस्कार",
    biography: "जीवनी",
    awardsAndNominations: "पुरस्कार और नामांकन",
    socialMedia: "सोशल मीडिया",
    similarActors: "समान कलाकार",
    filmographyExplorer: "फ़िल्मोग्राफ़ी एक्सप्लोरर",
    filterYear: "वर्ष",
    filterGenre: "शैली",
    filterRole: "भूमिका",
    allYears: "सभी वर्ष",
    allGenres: "सभी शैलियाँ",
    allRoles: "सभी भूमिकाएँ",
    searchCredits: "शीर्षक या पात्र खोजें...",
    sortBy: "क्रम",
    sortYearDesc: "नवीनतम पहले",
    sortRatingDesc: "सर्वोच्च रेटिंग",
    creditsShown: "क्रेडिट दिखाए गए",
    upcomingProjects: "आगामी परियोजनाएँ",
    revalidateProfile: "ISR रीवैलिडेट",
    revalidating: "अपडेट हो रहा है...",
    revalidated: "ISR कैश ताज़ा हुआ",
    viewMovie: "फ़िल्म देखें",
    languageLabel: "भाषा",
  },
  ja: {
    localeLabel: "日本語",
    born: "生年月日",
    placeOfBirth: "出生地",
    movies: "出演作品",
    titles: "作品",
    avgRating: "平均評価",
    totalAwards: "受賞歴",
    biography: "経歴",
    awardsAndNominations: "受賞・ノミネート",
    socialMedia: "公式SNS・リンク",
    similarActors: "関連俳優",
    filmographyExplorer: "フィルモグラフィ探索",
    filterYear: "年代",
    filterGenre: "ジャンル",
    filterRole: "役割",
    allYears: "すべて",
    allGenres: "すべて",
    allRoles: "すべて",
    searchCredits: "作品名・役名で検索...",
    sortBy: "並び替え",
    sortYearDesc: "新しい順",
    sortRatingDesc: "評価が高い順",
    creditsShown: "件表示",
    upcomingProjects: "今後の予定",
    revalidateProfile: "ISR再検証",
    revalidating: "更新中...",
    revalidated: "ISRキャッシュを更新しました",
    viewMovie: "作品を見る",
    languageLabel: "言語",
  },
};

export function resolveLocale(input?: string | null): SupportedLocale {
  if (!input) return "en";
  const normalized = input.toLowerCase().split(/[-_,;]/)[0]?.trim();
  if ((SUPPORTED_LOCALES as readonly string[]).includes(normalized)) {
    return normalized as SupportedLocale;
  }
  return "en";
}

export function getDictionary(locale: SupportedLocale): Dictionary {
  return DICTIONARIES[locale] ?? DICTIONARIES.en;
}
