// Roulette between friends: give each player a lane, a champion, or both,
// without duplicates, optionally with every champion from the same class.
import { pick, shuffle, type Rng } from "@/lib/random";
import { LANES, type Champion, type ChampionTag, type Lane } from "@/lib/types";

export type RouletteMode = "full" | "champions" | "lanes";

export interface RouletteOptions {
  mode: RouletteMode;
  /** Same class for everyone: a tag, "random" to draw one, or null for no theme. */
  theme: ChampionTag | "random" | null;
}

export interface RouletteAssignment {
  player: string;
  lane: Lane | null;
  championKey: number | null;
}

export interface RouletteResult {
  theme: ChampionTag | null;
  assignments: RouletteAssignment[];
}

const TAGS: ChampionTag[] = ["Fighter", "Tank", "Mage", "Assassin", "Marksman", "Support"];

function themedPool(champions: Champion[], theme: ChampionTag | null) {
  return theme ? champions.filter((c) => c.tags.includes(theme)) : champions;
}

function championFor(pool: Champion[], lane: Lane | null, taken: Set<number>, rng: Rng): number | null {
  const free = pool.filter((c) => !taken.has(c.key));
  const forLane = lane ? free.filter((c) => c.lanes.includes(lane)) : free;
  // A theme can leave a lane empty (no marksman jungler): fall back to any free themed champion.
  const choice = forLane.length ? forLane : free;
  return choice.length ? pick(choice, rng).key : null;
}

export function spin(players: string[], champions: Champion[], options: RouletteOptions, rng: Rng): RouletteResult {
  const theme = options.theme === "random" ? pick(TAGS, rng) : options.theme;
  const pool = themedPool(champions, theme);
  const lanes = options.mode === "champions" ? [] : shuffle(LANES, rng);
  const taken = new Set<number>();
  const assignments = players.map((player, i) => {
    const lane = options.mode === "champions" ? null : (lanes[i] ?? null);
    let championKey: number | null = null;
    if (options.mode !== "lanes") {
      championKey = championFor(pool, lane, taken, rng);
      if (championKey !== null) taken.add(championKey);
    }
    return { player, lane, championKey };
  });
  return { theme, assignments };
}

/** Redraws one player's champion, keeping everyone else's picks and lanes. */
export function respinPlayer(result: RouletteResult, index: number, champions: Champion[], rng: Rng): RouletteResult {
  const target = result.assignments[index];
  if (!target || target.championKey === null) return result;
  const taken = new Set(result.assignments.map((a) => a.championKey).filter((k): k is number => k !== null));
  const next = championFor(themedPool(champions, result.theme), target.lane, taken, rng);
  if (next === null) return result;
  const assignments = result.assignments.map((a, i) => (i === index ? { ...a, championKey: next } : a));
  return { ...result, assignments };
}

export function encodeRoulette(result: RouletteResult): string {
  const p = new URLSearchParams();
  if (result.theme) p.set("t", result.theme);
  p.set("p", result.assignments.map((a) => [a.player, a.lane ?? "", a.championKey ?? ""].join("~")).join("|"));
  return p.toString();
}

export function decodeRoulette(query: string, champions: Champion[]): RouletteResult | null {
  const p = new URLSearchParams(query);
  const raw = p.get("p");
  if (!raw) return null;
  const theme = (p.get("t") as ChampionTag | null) ?? null;
  if (theme && !TAGS.includes(theme)) return null;
  const assignments: RouletteAssignment[] = [];
  for (const part of raw.split("|").slice(0, 5)) {
    const [player, lane, key] = part.split("~");
    const championKey = key ? Number(key) : null;
    if (!player || (lane && !LANES.includes(lane as Lane))) return null;
    if (championKey !== null && !champions.some((c) => c.key === championKey)) return null;
    assignments.push({ player: player.slice(0, 24), lane: (lane as Lane) || null, championKey });
  }
  return assignments.length ? { theme, assignments } : null;
}
