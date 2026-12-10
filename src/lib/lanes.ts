import { LANES_BY_KEY } from "./lanes-data";
import type { ChampionTag, Lane } from "./types";

export const LANE_LABELS: Record<Lane, string> = {
  TOP: "Top",
  JUNGLE: "Jungle",
  MIDDLE: "Mid",
  BOTTOM: "Bot",
  SUPPORT: "Support",
};

export const TAG_LABELS: Record<ChampionTag, string> = {
  Fighter: "Combattant",
  Tank: "Tank",
  Mage: "Mage",
  Assassin: "Assassin",
  Marksman: "Tireur",
  Support: "Support",
};

const CODE_TO_LANE: Record<string, Lane> = { T: "TOP", J: "JUNGLE", M: "MIDDLE", B: "BOTTOM", S: "SUPPORT" };

const TAG_TO_LANE: Record<ChampionTag, Lane> = {
  Marksman: "BOTTOM",
  Support: "SUPPORT",
  Mage: "MIDDLE",
  Assassin: "MIDDLE",
  Fighter: "TOP",
  Tank: "TOP",
};

/** Lanes from the bundled wiki table, or a guess from the main class for brand-new champions. */
export function resolveLanes(key: number, tags: ChampionTag[]): { lanes: Lane[]; inferred: boolean } {
  const codes = LANES_BY_KEY[key];
  if (codes) {
    return { lanes: [...codes].map((c) => CODE_TO_LANE[c]).filter(Boolean), inferred: false };
  }
  const guess = tags.length ? TAG_TO_LANE[tags[0]] : "MIDDLE";
  return { lanes: [guess ?? "MIDDLE"], inferred: true };
}
