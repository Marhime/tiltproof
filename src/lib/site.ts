export const SITE_NAME = "Tiltproof";
export const SITE_TAGLINE = "Défis et modes aléatoires pour League of Legends";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export interface ModeInfo {
  slug: string;
  name: string;
  short: string;
  pitch: string;
}

export const MODES: ModeInfo[] = [
  {
    slug: "nuzlocke",
    name: "Nuzlocke",
    short: "Capture tes champions. Une seule vie.",
    pitch: "Un starter, une vie par champion. Gagne les rounds de capture pour recruter ceux que tu as tués, gère ton équipe de six et grimpe le plus haut possible.",
  },
  {
    slug: "ultimate-bravery",
    name: "Ultimate Bravery",
    short: "Champion, build, runes : tout au hasard.",
    pitch: "Un champion, un rôle, six objets, une page de runes et deux sorts tirés au sort. Aucun remboursement.",
  },
  {
    slug: "gauntlet",
    name: "Gauntlet",
    short: "Joue tous les champions, un par un.",
    pitch: "Une liste de champions à enchaîner, toute une classe ou tout le roster. Mode hardcore : on n'avance qu'en gagnant.",
  },
  {
    slug: "defis",
    name: "Défis aléatoires",
    short: "Des contraintes pour ta prochaine partie.",
    pitch: "Tire des défis à relever en partie, ou remplis une carte de bingo sur plusieurs games.",
  },
  {
    slug: "roulette",
    name: "Roulette entre potes",
    short: "Rôles et champions pour toute la team.",
    pitch: "Jusqu'à cinq joueurs : chacun reçoit un rôle et un champion qui le joue. Option compo à thème.",
  },
];

export const modeBySlug = (slug: string) => MODES.find((m) => m.slug === slug)!;
