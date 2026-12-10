// Ultimate Bravery: champion, lane, summoner spells, a full build, runes and a
// skill to max first, all drawn at random. Each part can be redrawn on its own,
// and a result round-trips through a URL query string so it can be shared.
import { pick, sample, type Rng } from "@/lib/random";
import { LANES, type BraveryData, type Champion, type Item, type Lane, type RuneStyle } from "@/lib/types";

const SMITE_ID = "SummonerSmite";
const FLASH_ID = "SummonerFlash";
/** Cassiopeia cannot buy boots. */
const NO_BOOTS_CHAMPIONS = new Set([69]);
const SKILLS = ["Q", "W", "E"] as const;
export type Skill = (typeof SKILLS)[number];

export interface BraveryOptions {
  lane: Lane | "ANY";
  /** Pick items that fit the champion (AP for mages, AD otherwise) instead of pure chaos. */
  coherentBuild: boolean;
  alwaysFlash: boolean;
}

export const DEFAULT_OPTIONS: BraveryOptions = { lane: "ANY", coherentBuild: false, alwaysFlash: false };

export interface RunePage {
  primaryStyle: number;
  /** Keystone then one rune per minor row. */
  primary: number[];
  secondaryStyle: number;
  secondary: number[];
  shards: number[];
}

export interface BraveryResult {
  championKey: number;
  lane: Lane;
  summoners: string[];
  items: number[];
  runes: RunePage;
  maxFirst: Skill;
}

export type BraveryPart = "champion" | "summoners" | "items" | "runes" | "skill";

function rollLaneAndChampion(data: BraveryData, options: BraveryOptions, rng: Rng, avoid?: number) {
  const lane = options.lane === "ANY" ? pick(LANES, rng) : options.lane;
  const pool = data.champions.filter((c) => c.lanes.includes(lane) && c.key !== avoid);
  const champion = pick(pool.length ? pool : data.champions, rng);
  return { lane, championKey: champion.key };
}

function rollSummoners(data: BraveryData, lane: Lane, options: BraveryOptions, rng: Rng): string[] {
  const chosen: string[] = [];
  if (lane === "JUNGLE") chosen.push(SMITE_ID);
  if (options.alwaysFlash) chosen.push(FLASH_ID);
  const rest = data.summoners.map((s) => s.id).filter((id) => id !== SMITE_ID && !chosen.includes(id));
  return [...chosen, ...sample(rest, 2 - chosen.length, rng)].slice(0, 2);
}

const isAp = (i: Item) => i.tags.includes("SpellDamage");
const isAd = (i: Item) => ["Damage", "CriticalStrike", "AttackSpeed", "ArmorPenetration"].some((t) => i.tags.includes(t));
const isTank = (i: Item) => !isAp(i) && !isAd(i);

export function itemPool(data: BraveryData, champion: Champion, coherent: boolean): Item[] {
  if (!coherent) return data.items;
  const fits = champion.info.magic > champion.info.attack ? isAp : isAd;
  const pool = data.items.filter((i) => fits(i) || isTank(i));
  return pool.length >= 5 ? pool : data.items;
}

function rollItems(data: BraveryData, champion: Champion, options: BraveryOptions, rng: Rng): number[] {
  const withBoots = !NO_BOOTS_CHAMPIONS.has(champion.key) && data.boots.length > 0;
  const legendaries = sample(itemPool(data, champion, options.coherentBuild), withBoots ? 5 : 6, rng);
  const build = legendaries.map((i) => i.id);
  return withBoots ? [pick(data.boots, rng).id, ...build] : build;
}

export function rollRunes(styles: RuneStyle[], shards: { id: number }[][], rng: Rng): RunePage {
  const [primaryStyle, secondaryStyle] = sample(styles, 2, rng);
  const primary = primaryStyle.slots.map((slot) => pick(slot, rng).id);
  const minorRows = sample([1, 2, 3].filter((i) => secondaryStyle.slots[i]), 2, rng).sort();
  const secondary = minorRows.map((row) => pick(secondaryStyle.slots[row], rng).id);
  return {
    primaryStyle: primaryStyle.id,
    primary,
    secondaryStyle: secondaryStyle.id,
    secondary,
    shards: shards.map((row) => pick(row, rng).id),
  };
}

export function rollBravery(data: BraveryData, options: BraveryOptions, rng: Rng): BraveryResult {
  const { lane, championKey } = rollLaneAndChampion(data, options, rng);
  const champion = data.champions.find((c) => c.key === championKey)!;
  return {
    championKey,
    lane,
    summoners: rollSummoners(data, lane, options, rng),
    items: rollItems(data, champion, options, rng),
    runes: rollRunes(data.styles, data.shards, rng),
    maxFirst: pick(SKILLS, rng),
  };
}

/** Redraws one part. A new champion also gets a build that suits it (boots rule, coherent items). */
export function rerollPart(result: BraveryResult, part: BraveryPart, data: BraveryData, options: BraveryOptions, rng: Rng): BraveryResult {
  switch (part) {
    case "champion": {
      const lockedLane = options.lane === "ANY" ? result.lane : options.lane;
      const next = rollLaneAndChampion(data, { ...options, lane: lockedLane }, rng, result.championKey);
      const champion = data.champions.find((c) => c.key === next.championKey)!;
      return { ...result, ...next, items: rollItems(data, champion, options, rng) };
    }
    case "summoners":
      return { ...result, summoners: rollSummoners(data, result.lane, options, rng) };
    case "items": {
      const champion = data.champions.find((c) => c.key === result.championKey)!;
      return { ...result, items: rollItems(data, champion, options, rng) };
    }
    case "runes":
      return { ...result, runes: rollRunes(data.styles, data.shards, rng) };
    case "skill":
      return { ...result, maxFirst: pick(SKILLS.filter((s) => s !== result.maxFirst), rng) };
  }
}

// --- Sharing ---------------------------------------------------------------

export function encodeBravery(r: BraveryResult): string {
  const p = new URLSearchParams({
    c: String(r.championKey),
    l: r.lane,
    s: r.summoners.join(","),
    i: r.items.join(","),
    r: [r.runes.primaryStyle, ...r.runes.primary].join(",") + ";" + [r.runes.secondaryStyle, ...r.runes.secondary].join(",") + ";" + r.runes.shards.join(","),
    k: r.maxFirst,
  });
  return p.toString();
}

/** Parses a shared result and checks every id against the current data. */
export function decodeBravery(query: string, data: BraveryData): BraveryResult | null {
  const p = new URLSearchParams(query);
  const nums = (s: string | undefined) => (s ? s.split(",").map(Number) : []);
  const championKey = Number(p.get("c"));
  const lane = p.get("l") as Lane;
  const summoners = (p.get("s") ?? "").split(",").filter(Boolean);
  const items = nums(p.get("i") ?? undefined);
  const [prim, sec, shards] = (p.get("r") ?? "").split(";");
  const [primaryStyle, ...primary] = nums(prim);
  const [secondaryStyle, ...secondary] = nums(sec);
  const maxFirst = p.get("k") as Skill;

  const itemIds = new Set([...data.items, ...data.boots].map((i) => i.id));
  const styleIds = new Set(data.styles.map((s) => s.id));
  const valid =
    data.champions.some((c) => c.key === championKey) &&
    LANES.includes(lane) &&
    summoners.length === 2 &&
    summoners.every((id) => data.summoners.some((s) => s.id === id)) &&
    items.length >= 1 &&
    items.every((id) => itemIds.has(id)) &&
    styleIds.has(primaryStyle) &&
    styleIds.has(secondaryStyle) &&
    primary.length === 4 &&
    secondary.length === 2 &&
    SKILLS.includes(maxFirst);
  if (!valid) return null;
  return {
    championKey,
    lane,
    summoners,
    items,
    runes: { primaryStyle, primary, secondaryStyle, secondary, shards: nums(shards) },
    maxFirst,
  };
}
