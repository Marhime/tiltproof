export const LANES = ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "SUPPORT"] as const;
export type Lane = (typeof LANES)[number];

export const CHAMPION_TAGS = ["Fighter", "Tank", "Mage", "Assassin", "Marksman", "Support"] as const;
export type ChampionTag = (typeof CHAMPION_TAGS)[number];

export interface ChampionInfo {
  attack: number;
  defense: number;
  magic: number;
  difficulty: number;
}

export interface Champion {
  /** Numeric champion key ("103" for Ahri), stable across patches and locales. */
  key: number;
  /** Data Dragon id ("Ahri", "MonkeyKing"), used for image paths. */
  id: string;
  name: string;
  title: string;
  tags: ChampionTag[];
  lanes: Lane[];
  /** True when the lanes were guessed from the champion's class. */
  lanesInferred: boolean;
  info: ChampionInfo;
}

export interface Item {
  id: number;
  name: string;
  gold: number;
  tags: string[];
}

export interface SummonerSpell {
  key: number;
  id: string;
  name: string;
}

export interface Rune {
  id: number;
  key: string;
  name: string;
  icon: string;
}

export interface RuneStyle {
  id: number;
  key: string;
  name: string;
  icon: string;
  /** slots[0] holds the keystones, slots[1..3] the minor runes. */
  slots: Rune[][];
}

export interface StatShard {
  id: number;
  name: string;
  icon: string;
}

export interface GameData {
  version: string;
  champions: Champion[];
}

export interface BraveryData extends GameData {
  items: Item[];
  boots: Item[];
  summoners: SummonerSpell[];
  styles: RuneStyle[];
  shards: StatShard[][];
}

export interface ChampionSpell {
  id: string;
  name: string;
  description: string;
  cooldown: string;
  image: string;
}

export interface ChampionDetail {
  id: string;
  key: number;
  name: string;
  title: string;
  lore: string;
  tags: ChampionTag[];
  info: ChampionInfo;
  partype: string;
  passive: { name: string; description: string; image: string };
  spells: ChampionSpell[];
  allytips: string[];
}
