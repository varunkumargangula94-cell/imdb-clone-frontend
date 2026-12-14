import type { SupportedLocale } from "@/lib/i18n/dictionaries";

export interface LocalizedText {
  en: string;
  es?: string;
  fr?: string;
  hi?: string;
  ja?: string;
}

export interface MovieMediaSlide {
  id: string;
  type: "image" | "trailer";
  title: string;
  url: string;
  thumbnail: string;
  embedUrl?: string;
  duration?: string;
}

export interface CastCredit {
  id: number;
  name: string;
  role: string;
  image: string;
  bio: string;
}

export interface MovieRecord {
  id: number;
  title: string;
  alternateTitles: LocalizedText;
  rating: number;
  year: number;
  duration: string;
  genre: string[];
  director: string;
  description: string;
  image: string;
  backdrop: string;
  cast: CastCredit[];
  trailer: string;
  mediaGallery: MovieMediaSlide[];
  awards: string[];
  boxOffice: string;
  language: string;
  productionCompany: string;
  releaseDate: string;
  metacriticScore: number;
  rottenTomatoesScore: number;
  votes: string;
  rank?: number;
  trending?: boolean;
  comingSoon?: boolean;
  updatedAt: number;
  published: boolean;
}

export interface ActorCredit {
  id: string;
  movieId: number;
  title: string;
  alternateTitles: LocalizedText;
  role: string;
  roleType: "Lead" | "Supporting" | "Cameo" | "Voice" | "Producer";
  year: number;
  rating: number;
  genre: string[];
  image: string;
}

export interface ActorAward {
  name: string;
  year: number;
  category: string;
  film: string;
  won: boolean;
}

export interface ActorRecord {
  id: number;
  name: string;
  alternateNames: LocalizedText;
  birthDate: string;
  birthPlace: string;
  nationality: string;
  height: string;
  biography: LocalizedText;
  image: string;
  coverImage: string;
  awards: ActorAward[];
  socialMedia: {
    instagram: string;
    twitter: string;
    imdb: string;
  };
  knownFor: {
    id: number;
    title: string;
    role: string;
    year: number;
    rating: number;
    image: string;
  }[];
  credits: ActorCredit[];
  similarActorIds: number[];
  stats: {
    moviesCount: number;
    totalAwards: number;
    avgRating: number;
    yearsActive: string;
  };
  upcomingProjects: {
    title: string;
    role: string;
    status: string;
    expectedRelease: string;
  }[];
  published: boolean;
  internalNotes?: string;
}

export interface ReviewRevision {
  version: number;
  editedAt: number;
  summary: string;
  diff: Array<{ op: "add" | "remove" | "same"; text: string }>;
}

export interface ReviewRecord {
  id: string;
  movieId: number;
  authorId: string;
  authorName: string;
  rating: number;
  title: string;
  body: string;
  spoiler: boolean;
  helpfulUp: number;
  helpfulDown: number;
  voters: Record<string, "up" | "down">;
  flags: Array<{ userId: string; reason: string; createdAt: number }>;
  revisions: ReviewRevision[];
  createdAt: number;
  updatedAt: number;
  deletedAt: number | null;
}

function buildExtraCredits(
  actorId: number,
  baseCredits: ActorCredit[]
): ActorCredit[] {
  const genresPool = [
    ["Drama", "History"],
    ["Sci-Fi", "Adventure"],
    ["Action", "Thriller"],
    ["Comedy", "Romance"],
    ["Crime", "Mystery"],
    ["Biography", "Drama"],
  ];
  const roleTypes: ActorCredit["roleType"][] = [
    "Lead",
    "Supporting",
    "Lead",
    "Cameo",
    "Voice",
    "Producer",
  ];
  const images = [
    "https://images.unsplash.com/photo-1534809027769-b00d750a6bac?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1440404653325-ab127d49abc1?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1509347528160-9a9e33742cdb?auto=format&fit=crop&w=800&q=80",
  ];
  const list = [...baseCredits];
  for (let i = 0; i < 42; i++) {
    const year = 2024 - (i % 15);
    const g = genresPool[i % genresPool.length];
    const rt = roleTypes[i % roleTypes.length];
    const movieId = ((actorId + i) % 8) + 1;
    list.push({
      id: `a${actorId}-c${i + 10}`,
      movieId,
      title: `Chronicles of Cinema Vol. ${i + 1}`,
      alternateTitles: {
        en: `Chronicles of Cinema Vol. ${i + 1}`,
        es: `Crónicas del Cine Vol. ${i + 1}`,
        fr: `Chroniques du Cinéma Vol. ${i + 1}`,
        hi: `सिनेमा की गाथा भाग ${i + 1}`,
        ja: `シネマ年代記 第${i + 1}巻`,
      },
      role: rt === "Producer" ? "Executive Producer" : `Character #${i + 1}`,
      roleType: rt,
      year,
      rating: Number((7.0 + ((i * 7) % 24) / 10).toFixed(1)),
      genre: g,
      image: images[i % images.length],
    });
  }
  return list;
}

export const SEED_MOVIES: MovieRecord[] = [
  {
    id: 1,
    title: "Dune: Part Two",
    alternateTitles: {
      en: "Dune: Part Two",
      es: "Duna: Parte Dos",
      fr: "Dune : Deuxième Partie",
      hi: "ड्यून: पार्ट टू",
      ja: "デューン 砂の惑星 PART2",
    },
    rating: 8.8,
    year: 2024,
    duration: "166 min",
    genre: ["Action", "Adventure", "Drama", "Sci-Fi"],
    director: "Denis Villeneuve",
    description:
      "Paul Atreides unites with Chani and the Fremen while seeking revenge against the conspirators who destroyed his family. Facing a choice between the love of his life and the fate of the universe, he endeavors to prevent a terrible future only he can foresee.",
    image:
      "https://images.unsplash.com/photo-1534809027769-b00d750a6bac?auto=format&fit=crop&w=1200&q=80",
    backdrop:
      "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&w=1600&q=80",
    cast: [
      {
        id: 1,
        name: "Timothée Chalamet",
        role: "Paul Atreides",
        image:
          "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80",
        bio: "Academy Award-nominated actor known for Call Me by Your Name, Wonka, and Dune.",
      },
      {
        id: 2,
        name: "Zendaya",
        role: "Chani",
        image:
          "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80",
        bio: "Two-time Emmy-winning actress and producer.",
      },
    ],
    trailer: "https://www.youtube-nocookie.com/embed/Way9Dexny3w",
    mediaGallery: [
      {
        id: "m1-s1",
        type: "trailer",
        title: "Official IMAX Trailer",
        url: "https://www.youtube-nocookie.com/embed/Way9Dexny3w",
        embedUrl: "https://www.youtube-nocookie.com/embed/Way9Dexny3w",
        thumbnail:
          "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&w=1200&q=80",
        duration: "3:04",
      },
      {
        id: "m1-s2",
        type: "image",
        title: "Arrakis Sandstorm Still",
        url: "https://images.unsplash.com/photo-1534809027769-b00d750a6bac?auto=format&fit=crop&w=1400&q=80",
        thumbnail:
          "https://images.unsplash.com/photo-1534809027769-b00d750a6bac?auto=format&fit=crop&w=600&q=80",
      },
      {
        id: "m1-s3",
        type: "image",
        title: "Deep Desert Horizon",
        url: "https://images.unsplash.com/photo-1509347528160-9a9e33742cdb?auto=format&fit=crop&w=1400&q=80",
        thumbnail:
          "https://images.unsplash.com/photo-1509347528160-9a9e33742cdb?auto=format&fit=crop&w=600&q=80",
      },
      {
        id: "m1-s4",
        type: "image",
        title: "Orbital Fleet Sequence",
        url: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1400&q=80",
        thumbnail:
          "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=600&q=80",
      },
    ],
    awards: ["Academy Award Winner — Sound", "Academy Award Winner — Visual Effects"],
    boxOffice: "$714.4M",
    language: "English",
    productionCompany: "Legendary Entertainment",
    releaseDate: "2024-03-01",
    metacriticScore: 81,
    rottenTomatoesScore: 94,
    votes: "580K",
    rank: 4,
    trending: true,
    updatedAt: 1735689600000,
    published: true,
  },
  {
    id: 2,
    title: "Poor Things",
    alternateTitles: {
      en: "Poor Things",
      es: "Pobres Criaturas",
      fr: "Pauvres Créatures",
      hi: "पुअर थिंग्स",
      ja: "哀れなるものたち",
    },
    rating: 8.4,
    year: 2023,
    duration: "141 min",
    genre: ["Comedy", "Drama", "Romance", "Sci-Fi"],
    director: "Yorgos Lanthimos",
    description:
      "The incredible tale of Bella Baxter, a young woman brought back to life by the brilliant and unorthodox scientist Dr. Godwin Baxter. Under his protection, Bella is eager to learn.",
    image:
      "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=1200&q=80",
    backdrop:
      "https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=1600&q=80",
    cast: [
      {
        id: 5,
        name: "Emma Stone",
        role: "Bella Baxter",
        image:
          "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=800&q=80",
        bio: "Two-time Academy Award-winning actress.",
      },
      {
        id: 6,
        name: "Willem Dafoe",
        role: "Dr. Godwin Baxter",
        image:
          "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80",
        bio: "Legendary character actor with four Oscar nominations.",
      },
    ],
    trailer: "https://www.youtube-nocookie.com/embed/RlbR5N6veqw",
    mediaGallery: [
      {
        id: "m2-s1",
        type: "trailer",
        title: "Official Theatrical Trailer",
        url: "https://www.youtube-nocookie.com/embed/RlbR5N6veqw",
        embedUrl: "https://www.youtube-nocookie.com/embed/RlbR5N6veqw",
        thumbnail:
          "https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=1200&q=80",
        duration: "2:21",
      },
      {
        id: "m2-s2",
        type: "image",
        title: "Lisbon Harbor Sequence",
        url: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=1400&q=80",
        thumbnail:
          "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=600&q=80",
      },
    ],
    awards: ["Academy Award Winner — Best Actress", "Venice Golden Lion Winner"],
    boxOffice: "$117.6M",
    language: "English",
    productionCompany: "Searchlight Pictures",
    releaseDate: "2023-12-08",
    metacriticScore: 87,
    rottenTomatoesScore: 92,
    votes: "310K",
    trending: true,
    updatedAt: 1735689600000,
    published: true,
  },
  {
    id: 3,
    title: "Oppenheimer",
    alternateTitles: {
      en: "Oppenheimer",
      es: "Oppenheimer",
      fr: "Oppenheimer",
      hi: "ओपेनहाइमर",
      ja: "オッペンハイマー",
    },
    rating: 8.9,
    year: 2023,
    duration: "180 min",
    genre: ["Biography", "Drama", "History"],
    director: "Christopher Nolan",
    description:
      "The story of American scientist J. Robert Oppenheimer and his role in the development of the atomic bomb during World War II, exploring the moral complexities and consequences of scientific discovery.",
    image:
      "https://images.unsplash.com/photo-1440404653325-ab127d49abc1?auto=format&fit=crop&w=1200&q=80",
    backdrop:
      "https://images.unsplash.com/photo-1475274047050-1d0c0975c63e?auto=format&fit=crop&w=1600&q=80",
    cast: [
      {
        id: 3,
        name: "Cillian Murphy",
        role: "J. Robert Oppenheimer",
        image:
          "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&q=80",
        bio: "Academy Award-winning Irish actor.",
      },
      {
        id: 4,
        name: "Emily Blunt",
        role: "Katherine Oppenheimer",
        image:
          "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=800&q=80",
        bio: "Acclaimed British-American actress.",
      },
    ],
    trailer: "https://www.youtube-nocookie.com/embed/uYPbbksJxIg",
    mediaGallery: [
      {
        id: "m3-s1",
        type: "trailer",
        title: "IMAX 70mm Trailer",
        url: "https://www.youtube-nocookie.com/embed/uYPbbksJxIg",
        embedUrl: "https://www.youtube-nocookie.com/embed/uYPbbksJxIg",
        thumbnail:
          "https://images.unsplash.com/photo-1475274047050-1d0c0975c63e?auto=format&fit=crop&w=1200&q=80",
        duration: "3:06",
      },
      {
        id: "m3-s2",
        type: "image",
        title: "Los Alamos Trinity Test",
        url: "https://images.unsplash.com/photo-1440404653325-ab127d49abc1?auto=format&fit=crop&w=1400&q=80",
        thumbnail:
          "https://images.unsplash.com/photo-1440404653325-ab127d49abc1?auto=format&fit=crop&w=600&q=80",
      },
    ],
    awards: ["Academy Award Winner — Best Picture", "BAFTA Winner", "Golden Globe Winner"],
    boxOffice: "$975.6M",
    language: "English",
    productionCompany: "Universal Pictures",
    releaseDate: "2023-07-21",
    metacriticScore: 89,
    rottenTomatoesScore: 93,
    votes: "820K",
    rank: 3,
    trending: true,
    updatedAt: 1735689600000,
    published: true,
  },
  {
    id: 4,
    title: "The Batman",
    alternateTitles: {
      en: "The Batman",
      es: "Batman",
      fr: "The Batman",
      hi: "द बैटमैन",
      ja: "THE BATMAN－ザ・バットマン－",
    },
    rating: 8.5,
    year: 2022,
    duration: "176 min",
    genre: ["Action", "Crime", "Drama"],
    director: "Matt Reeves",
    description:
      "When a sadistic serial killer begins murdering key political figures in Gotham, Batman is forced to investigate the city's hidden corruption.",
    image:
      "https://images.unsplash.com/photo-1509347528160-9a9e33742cdb?auto=format&fit=crop&w=1200&q=80",
    backdrop:
      "https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=1600&q=80",
    cast: [
      {
        id: 1,
        name: "Timothée Chalamet",
        role: "Guest Cameo",
        image:
          "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80",
        bio: "Academy Award-nominated actor.",
      },
    ],
    trailer: "https://www.youtube-nocookie.com/embed/mqqft2x_Aa4",
    mediaGallery: [
      {
        id: "m4-s1",
        type: "trailer",
        title: "Main Trailer",
        url: "https://www.youtube-nocookie.com/embed/mqqft2x_Aa4",
        embedUrl: "https://www.youtube-nocookie.com/embed/mqqft2x_Aa4",
        thumbnail:
          "https://images.unsplash.com/photo-1509347528160-9a9e33742cdb?auto=format&fit=crop&w=1200&q=80",
        duration: "2:39",
      },
    ],
    awards: ["Academy Award Nominee — Cinematography"],
    boxOffice: "$772.2M",
    language: "English",
    productionCompany: "Warner Bros. Pictures",
    releaseDate: "2022-03-04",
    metacriticScore: 72,
    rottenTomatoesScore: 85,
    votes: "790K",
    trending: true,
    updatedAt: 1735689600000,
    published: true,
  },
  {
    id: 5,
    title: "Killers of the Flower Moon",
    alternateTitles: {
      en: "Killers of the Flower Moon",
      es: "Los asesinos de la luna",
      fr: "Killers of the Flower Moon",
      hi: "किलर्स ऑफ़ द फ्लावर मून",
      ja: "キラーズ・オブ・ザ・フラワームーン",
    },
    rating: 8.7,
    year: 2023,
    duration: "206 min",
    genre: ["Crime", "Drama", "History"],
    director: "Martin Scorsese",
    description:
      "Members of the Osage tribe in the United States are murdered under mysterious circumstances in the 1920s, sparking a major F.B.I. investigation.",
    image:
      "https://images.unsplash.com/photo-1533928298208-27ff66555d8d?auto=format&fit=crop&w=1200&q=80",
    backdrop:
      "https://images.unsplash.com/photo-1533073526757-2c8ca1df9f1c?auto=format&fit=crop&w=1600&q=80",
    cast: [
      {
        id: 2,
        name: "Zendaya",
        role: "Guest Feature",
        image:
          "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80",
        bio: "Acclaimed actress.",
      },
    ],
    trailer: "https://www.youtube-nocookie.com/embed/EP34Yoxs3fq",
    mediaGallery: [
      {
        id: "m5-s1",
        type: "image",
        title: "Osage Prairie Wide Shot",
        url: "https://images.unsplash.com/photo-1533928298208-27ff66555d8d?auto=format&fit=crop&w=1400&q=80",
        thumbnail:
          "https://images.unsplash.com/photo-1533928298208-27ff66555d8d?auto=format&fit=crop&w=600&q=80",
      },
    ],
    awards: ["10 Academy Award Nominations"],
    boxOffice: "$158.8M",
    language: "English",
    productionCompany: "Apple Original Films",
    releaseDate: "2023-10-20",
    metacriticScore: 89,
    rottenTomatoesScore: 93,
    votes: "260K",
    trending: true,
    updatedAt: 1735689600000,
    published: true,
  },
  {
    id: 6,
    title: "The Shawshank Redemption",
    alternateTitles: {
      en: "The Shawshank Redemption",
      es: "Cadena perpetua",
      fr: "Les Évadés",
      hi: "द शॉशैंक रिडेम्पशन",
      ja: "ショーシャンクの空に",
    },
    rating: 9.3,
    year: 1994,
    duration: "142 min",
    genre: ["Drama"],
    director: "Frank Darabont",
    description:
      "Over the course of several years, two convicts form a friendship, seeking consolation and, eventually, redemption through basic compassion.",
    image:
      "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=1200&q=80",
    backdrop:
      "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=1600&q=80",
    cast: [],
    trailer: "https://www.youtube-nocookie.com/embed/NmzuHjWmXOc",
    mediaGallery: [
      {
        id: "m6-s1",
        type: "image",
        title: "Classic Film Frame",
        url: "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=1400&q=80",
        thumbnail:
          "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=600&q=80",
      },
    ],
    awards: ["7 Academy Award Nominations"],
    boxOffice: "$73.3M",
    language: "English",
    productionCompany: "Castle Rock Entertainment",
    releaseDate: "1994-09-23",
    metacriticScore: 82,
    rottenTomatoesScore: 91,
    votes: "2.9M",
    rank: 1,
    updatedAt: 1735689600000,
    published: true,
  },
  {
    id: 7,
    title: "The Godfather",
    alternateTitles: {
      en: "The Godfather",
      es: "El Padrino",
      fr: "Le Parrain",
      hi: "द गॉडफादर",
      ja: "ゴッドファーザー",
    },
    rating: 9.2,
    year: 1972,
    duration: "175 min",
    genre: ["Crime", "Drama"],
    director: "Francis Ford Coppola",
    description:
      "The aging patriarch of an organized crime dynasty transfers control of his clandestine empire to his reluctant youngest son.",
    image:
      "https://images.unsplash.com/photo-1535016120720-40c646be5580?auto=format&fit=crop&w=1200&q=80",
    backdrop:
      "https://images.unsplash.com/photo-1535016120720-40c646be5580?auto=format&fit=crop&w=1600&q=80",
    cast: [],
    trailer: "https://www.youtube-nocookie.com/embed/UaVTIH8mujA",
    mediaGallery: [],
    awards: ["Academy Award Winner — Best Picture"],
    boxOffice: "$250.3M",
    language: "English",
    productionCompany: "Paramount Pictures",
    releaseDate: "1972-03-24",
    metacriticScore: 100,
    rottenTomatoesScore: 97,
    votes: "2.1M",
    rank: 2,
    updatedAt: 1735689600000,
    published: true,
  },
  {
    id: 8,
    title: "Kingdom of the Planet of the Apes",
    alternateTitles: {
      en: "Kingdom of the Planet of the Apes",
      es: "El reino del planeta de los simios",
      fr: "La Planète des singes : Le Nouveau Royaume",
      hi: "किंगडम ऑफ़ द प्लैनेट ऑफ़ द एप्स",
      ja: "猿の惑星／キングダム",
    },
    rating: 8.3,
    year: 2024,
    duration: "145 min",
    genre: ["Action", "Adventure", "Sci-Fi"],
    director: "Wes Ball",
    description:
      "Many years after the reign of Caesar, a young ape goes on a journey that will lead him to question everything he's been taught about the past.",
    image:
      "https://images.unsplash.com/photo-1533973860717-d49dfd14cf64?auto=format&fit=crop&w=1200&q=80",
    backdrop:
      "https://images.unsplash.com/photo-1533973860717-d49dfd14cf64?auto=format&fit=crop&w=1600&q=80",
    cast: [],
    trailer: "https://www.youtube-nocookie.com/embed/XtFI7SNtVpY",
    mediaGallery: [],
    awards: ["Visual Effects Society Nominee"],
    boxOffice: "$397.4M",
    language: "English",
    productionCompany: "20th Century Studios",
    releaseDate: "2024-05-10",
    metacriticScore: 66,
    rottenTomatoesScore: 80,
    votes: "140K",
    comingSoon: true,
    updatedAt: 1735689600000,
    published: true,
  },
];

export const SEED_ACTORS: ActorRecord[] = [
  {
    id: 1,
    name: "Timothée Chalamet",
    alternateNames: {
      en: "Timothée Chalamet",
      es: "Timothée Chalamet",
      fr: "Timothée Hal Chalamet",
      hi: "टिमोथी चालमेट",
      ja: "ティモシー・シャラメ",
    },
    birthDate: "December 27, 1995",
    birthPlace: "New York City, New York, USA",
    nationality: "American-French",
    height: "5' 10\" (1.78 m)",
    biography: {
      en: "Timothée Hal Chalamet is an American and French actor. He has received various accolades, including nominations for two Academy Awards, four Golden Globe Awards, and four BAFTA Film Awards. Known for complex dramatic roles and blockbuster sci-fi epics alike.",
      es: "Timothée Hal Chalamet es un actor estadounidense-francés. Ha recibido múltiples reconocimientos, incluyendo nominaciones al Óscar, Globo de Oro y premios BAFTA.",
      fr: "Timothée Hal Chalamet est un acteur franco-américain nommé aux Oscars, aux Golden Globes et aux BAFTA.",
      hi: "टिमोथी हाल चालमेट एक अमेरिकी-फ़्रांसीसी अभिनेता हैं, जिन्हें अकादमी पुरस्कार और बाफ्टा नामांकन प्राप्त हुए हैं।",
      ja: "ティモシー・ハル・シャラメはアメリカとフランスの俳優。アカデミー賞・ゴールデングローブ賞・BAFTA賞ノミネート歴を持つ。",
    },
    image:
      "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80",
    coverImage:
      "https://images.unsplash.com/photo-1492446845049-9c50cc313f00?auto=format&fit=crop&w=1600&q=80",
    awards: [
      {
        name: "Academy Award Nomination",
        year: 2018,
        category: "Best Actor",
        film: "Call Me by Your Name",
        won: false,
      },
      {
        name: "SAG Award Winner",
        year: 2025,
        category: "Outstanding Male Actor in a Leading Role",
        film: "A Complete Unknown",
        won: true,
      },
      {
        name: "BAFTA Nomination",
        year: 2018,
        category: "Best Actor in a Leading Role",
        film: "Call Me by Your Name",
        won: false,
      },
    ],
    socialMedia: {
      instagram: "https://instagram.com/tchalamet",
      twitter: "https://twitter.com/realchalamet",
      imdb: "https://www.imdb.com/name/nm3154303/",
    },
    knownFor: [
      {
        id: 1,
        title: "Dune: Part Two",
        role: "Paul Atreides",
        year: 2024,
        rating: 8.8,
        image:
          "https://images.unsplash.com/photo-1534809027769-b00d750a6bac?auto=format&fit=crop&w=800&q=80",
      },
      {
        id: 3,
        title: "Oppenheimer",
        role: "Featured Credit",
        year: 2023,
        rating: 8.9,
        image:
          "https://images.unsplash.com/photo-1440404653325-ab127d49abc1?auto=format&fit=crop&w=800&q=80",
      },
      {
        id: 2,
        title: "Wonka",
        role: "Willy Wonka",
        year: 2023,
        rating: 7.2,
        image:
          "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=800&q=80",
      },
    ],
    credits: buildExtraCredits(1, [
      {
        id: "a1-c1",
        movieId: 1,
        title: "Dune: Part Two",
        alternateTitles: {
          en: "Dune: Part Two",
          es: "Duna: Parte Dos",
          fr: "Dune : Deuxième Partie",
          hi: "ड्यून: पार्ट टू",
          ja: "デューン 砂の惑星 PART2",
        },
        role: "Paul Atreides",
        roleType: "Lead",
        year: 2024,
        rating: 8.8,
        genre: ["Sci-Fi", "Action", "Adventure"],
        image:
          "https://images.unsplash.com/photo-1534809027769-b00d750a6bac?auto=format&fit=crop&w=800&q=80",
      },
      {
        id: "a1-c2",
        movieId: 2,
        title: "Wonka",
        alternateTitles: {
          en: "Wonka",
          es: "Wonka",
          fr: "Wonka",
          hi: "वोंका",
          ja: "ウォンカとチョコレート工場のはじまり",
        },
        role: "Willy Wonka",
        roleType: "Lead",
        year: 2023,
        rating: 7.2,
        genre: ["Comedy", "Adventure", "Drama"],
        image:
          "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=800&q=80",
      },
    ]),
    similarActorIds: [2, 3, 5],
    stats: {
      moviesCount: 44,
      totalAwards: 18,
      avgRating: 8.4,
      yearsActive: "2012-present",
    },
    upcomingProjects: [
      {
        title: "Marty Supreme",
        role: "Marty Reisman",
        status: "Post-production",
        expectedRelease: "2025",
      },
      {
        title: "Dune: Messiah",
        role: "Paul Atreides",
        status: "Pre-production",
        expectedRelease: "2026",
      },
    ],
    published: true,
    internalNotes: "Moderator-only field: verified representation contact.",
  },
  {
    id: 2,
    name: "Zendaya",
    alternateNames: {
      en: "Zendaya",
      es: "Zendaya",
      fr: "Zendaya",
      hi: "ज़ेंडाया",
      ja: "ゼンデイヤ",
    },
    birthDate: "September 1, 1996",
    birthPlace: "Oakland, California, USA",
    nationality: "American",
    height: "5' 10\" (1.78 m)",
    biography: {
      en: "Zendaya is an American actress and singer who has earned two Primetime Emmy Awards and a Golden Globe Award for her performances across prestige television and blockbuster cinema.",
      es: "Zendaya es una actriz y cantante estadounidense ganadora de dos premios Emmy y un Globo de Oro.",
      fr: "Zendaya est une actrice et chanteuse américaine récompensée par deux Emmy Awards et un Golden Globe.",
      hi: "ज़ेंडाया एक अमेरिकी अभिनेत्री और गायिका हैं जिन्होंने दो एमी पुरस्कार और गोल्डन ग्लोब जीता है।",
      ja: "ゼンデイヤはアメリカの女優・歌手。エミー賞2度、ゴールデングローブ賞受賞。",
    },
    image:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80",
    coverImage:
      "https://images.unsplash.com/photo-1517142089942-ba376ce32a2e?auto=format&fit=crop&w=1600&q=80",
    awards: [
      {
        name: "Primetime Emmy Award",
        year: 2020,
        category: "Outstanding Lead Actress in a Drama Series",
        film: "Euphoria",
        won: true,
      },
      {
        name: "Primetime Emmy Award",
        year: 2022,
        category: "Outstanding Lead Actress in a Drama Series",
        film: "Euphoria",
        won: true,
      },
    ],
    socialMedia: {
      instagram: "https://instagram.com/zendaya",
      twitter: "https://twitter.com/zendaya",
      imdb: "https://www.imdb.com/name/nm3918035/",
    },
    knownFor: [
      {
        id: 1,
        title: "Dune: Part Two",
        role: "Chani",
        year: 2024,
        rating: 8.8,
        image:
          "https://images.unsplash.com/photo-1534809027769-b00d750a6bac?auto=format&fit=crop&w=800&q=80",
      },
      {
        id: 5,
        title: "Challengers",
        role: "Tashi Duncan",
        year: 2024,
        rating: 8.1,
        image:
          "https://images.unsplash.com/photo-1533928298208-27ff66555d8d?auto=format&fit=crop&w=800&q=80",
      },
    ],
    credits: buildExtraCredits(2, [
      {
        id: "a2-c1",
        movieId: 1,
        title: "Dune: Part Two",
        alternateTitles: {
          en: "Dune: Part Two",
          es: "Duna: Parte Dos",
          fr: "Dune : Deuxième Partie",
          hi: "ड्यून: पार्ट टू",
          ja: "デューン 砂の惑星 PART2",
        },
        role: "Chani",
        roleType: "Lead",
        year: 2024,
        rating: 8.8,
        genre: ["Sci-Fi", "Action", "Adventure"],
        image:
          "https://images.unsplash.com/photo-1534809027769-b00d750a6bac?auto=format&fit=crop&w=800&q=80",
      },
    ]),
    similarActorIds: [1, 4, 5],
    stats: {
      moviesCount: 43,
      totalAwards: 22,
      avgRating: 8.2,
      yearsActive: "2010-present",
    },
    upcomingProjects: [
      {
        title: "The Odyssey",
        role: "Principal Cast",
        status: "Pre-production",
        expectedRelease: "2026",
      },
    ],
    published: true,
  },
  {
    id: 3,
    name: "Cillian Murphy",
    alternateNames: {
      en: "Cillian Murphy",
      es: "Cillian Murphy",
      fr: "Cillian Murphy",
      hi: "किलियन मर्फी",
      ja: "キリアン・マーフィー",
    },
    birthDate: "May 25, 1976",
    birthPlace: "Douglas, Cork, Ireland",
    nationality: "Irish",
    height: "5' 8\" (1.72 m)",
    biography: {
      en: "Cillian Murphy is an Academy Award-winning Irish actor renowned for Oppenheimer, Peaky Blinders, Inception, and 28 Days Later.",
      es: "Cillian Murphy es un actor irlandés ganador del premio Óscar por Oppenheimer.",
      fr: "Cillian Murphy est un acteur irlandais lauréat de l'Oscar du meilleur acteur pour Oppenheimer.",
      hi: "किलियन मर्फी ऑस्कर विजेता आयरिश अभिनेता हैं।",
      ja: "キリアン・マーフィーは『オッペンハイマー』でアカデミー主演男優賞を受賞したアイルランドの俳優。",
    },
    image:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&q=80",
    coverImage:
      "https://images.unsplash.com/photo-1475274047050-1d0c0975c63e?auto=format&fit=crop&w=1600&q=80",
    awards: [
      {
        name: "Academy Award Winner",
        year: 2024,
        category: "Best Actor",
        film: "Oppenheimer",
        won: true,
      },
      {
        name: "BAFTA Winner",
        year: 2024,
        category: "Best Actor in a Leading Role",
        film: "Oppenheimer",
        won: true,
      },
    ],
    socialMedia: {
      instagram: "https://instagram.com",
      twitter: "https://twitter.com",
      imdb: "https://www.imdb.com/name/nm0614165/",
    },
    knownFor: [
      {
        id: 3,
        title: "Oppenheimer",
        role: "J. Robert Oppenheimer",
        year: 2023,
        rating: 8.9,
        image:
          "https://images.unsplash.com/photo-1440404653325-ab127d49abc1?auto=format&fit=crop&w=800&q=80",
      },
    ],
    credits: buildExtraCredits(3, [
      {
        id: "a3-c1",
        movieId: 3,
        title: "Oppenheimer",
        alternateTitles: { en: "Oppenheimer", ja: "オッペンハイマー", hi: "ओपेनहाइमर" },
        role: "J. Robert Oppenheimer",
        roleType: "Lead",
        year: 2023,
        rating: 8.9,
        genre: ["Biography", "Drama", "History"],
        image:
          "https://images.unsplash.com/photo-1440404653325-ab127d49abc1?auto=format&fit=crop&w=800&q=80",
      },
    ]),
    similarActorIds: [1, 4, 6],
    stats: {
      moviesCount: 43,
      totalAwards: 28,
      avgRating: 8.5,
      yearsActive: "1996-present",
    },
    upcomingProjects: [
      {
        title: "28 Years Later",
        role: "Executive Producer / Cast",
        status: "Post-production",
        expectedRelease: "2025",
      },
    ],
    published: true,
  },
  {
    id: 5,
    name: "Emma Stone",
    alternateNames: {
      en: "Emma Stone",
      es: "Emma Stone",
      fr: "Emma Stone",
      hi: "एमा स्टोन",
      ja: "エマ・ストーン",
    },
    birthDate: "November 6, 1988",
    birthPlace: "Scottsdale, Arizona, USA",
    nationality: "American",
    height: "5' 6\" (1.68 m)",
    biography: {
      en: "Emily Jean 'Emma' Stone is an American actress and producer who has won two Academy Awards for Best Actress for La La Land and Poor Things.",
    },
    image:
      "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=800&q=80",
    coverImage:
      "https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=1600&q=80",
    awards: [
      {
        name: "Academy Award Winner",
        year: 2024,
        category: "Best Actress",
        film: "Poor Things",
        won: true,
      },
      {
        name: "Academy Award Winner",
        year: 2017,
        category: "Best Actress",
        film: "La La Land",
        won: true,
      },
    ],
    socialMedia: {
      instagram: "https://instagram.com",
      twitter: "https://twitter.com",
      imdb: "https://www.imdb.com/name/nm1297015/",
    },
    knownFor: [
      {
        id: 2,
        title: "Poor Things",
        role: "Bella Baxter",
        year: 2023,
        rating: 8.4,
        image:
          "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=800&q=80",
      },
    ],
    credits: buildExtraCredits(5, [
      {
        id: "a5-c1",
        movieId: 2,
        title: "Poor Things",
        alternateTitles: { en: "Poor Things", es: "Pobres Criaturas", fr: "Pauvres Créatures" },
        role: "Bella Baxter",
        roleType: "Lead",
        year: 2023,
        rating: 8.4,
        genre: ["Comedy", "Drama", "Sci-Fi"],
        image:
          "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=800&q=80",
      },
    ]),
    similarActorIds: [1, 2, 3],
    stats: {
      moviesCount: 43,
      totalAwards: 34,
      avgRating: 8.1,
      yearsActive: "2004-present",
    },
    upcomingProjects: [
      {
        title: "Bugonia",
        role: "Lead",
        status: "Filming",
        expectedRelease: "2025",
      },
    ],
    published: true,
  },
];

export function getLocalizedField(
  field: LocalizedText,
  locale: SupportedLocale
): string {
  return field[locale] ?? field.en;
}

export function buildSeedReviews(): ReviewRecord[] {
  const reviews: ReviewRecord[] = [];
  const sampleTitles = [
    "Masterpiece of sci-fi worldbuilding",
    "Stunning IMAX sound design and scale",
    "Pacing slows in the middle act, still phenomenal",
    "Career-defining cinematography",
    "A visceral theatrical experience",
  ];
  const sampleBodies = [
    "Every frame feels sculpted for the big screen. The interplay between Hans Zimmer's score and the desert soundscapes elevates the story far beyond typical blockbusters.",
    "Strong performances across the ensemble, particularly in the second half when the political intrigue sharpens. Worth revisiting for the visual details alone.",
    "Ambitious, atmospheric, and uncompromising in tone. A few subplots could breathe more, yet the emotional arc lands with genuine weight.",
  ];
  const baseTs = 1735000000000;
  // Seed 110 reviews for movie 1 to test 100-review pagination & smoothness
  for (let i = 1; i <= 110; i++) {
    const up = (i * 13) % 47;
    const down = (i * 5) % 19;
    reviews.push({
      id: `rev-seed-1-${i}`,
      movieId: 1,
      authorId: `critic-${(i % 12) + 1}`,
      authorName: `FilmCritic_${(i % 12) + 1}`,
      rating: 6 + (i % 5),
      title: `${sampleTitles[i % sampleTitles.length]} (#${i})`,
      body: sampleBodies[i % sampleBodies.length],
      spoiler: i % 9 === 0,
      helpfulUp: up,
      helpfulDown: down,
      voters: {},
      flags: [],
      revisions: [],
      createdAt: baseTs + i * 60_000,
      updatedAt: baseTs + i * 60_000,
      deletedAt: null,
    });
  }
  // Seed reviews for movies 2..5
  for (let m = 2; m <= 5; m++) {
    for (let j = 1; j <= 6; j++) {
      reviews.push({
        id: `rev-seed-${m}-${j}`,
        movieId: m,
        authorId: `critic-${j}`,
        authorName: `Reviewer_${j}`,
        rating: 7 + (j % 4),
        title: sampleTitles[(m + j) % sampleTitles.length],
        body: sampleBodies[(m + j) % sampleBodies.length],
        spoiler: false,
        helpfulUp: 10 + j * 3,
        helpfulDown: j,
        voters: {},
        flags: [],
        revisions: [],
        createdAt: baseTs + j * 120_000,
        updatedAt: baseTs + j * 120_000,
        deletedAt: null,
      });
    }
  }
  return reviews;
}
