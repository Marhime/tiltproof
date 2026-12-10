// Nuzlocke rules: every loss costs the champion a life; at zero lives it is dead
// for the rest of the run. All functions are pure and return a new run.
import { pick, type Rng } from "@/lib/random";
import { LANES, type Champion, type Lane } from "@/lib/types";

export type RollMode = "champion" | "lane";
export type GameResult = "win" | "loss";

export interface NuzlockeRules {
  /** Losses a champion can take before dying. */
  lives: number;
  startingRerolls: number;
  /** Earn one reroll every N wins (0 = never). */
  rerollEveryWins: number;
  /** "lane": draw a lane among the active ones, then a champion for it. */
  rollMode: RollMode;
  /** Draw only among the least played champions, so everyone gets a turn. */
  fairRotation: boolean;
}

export const DEFAULT_RULES: NuzlockeRules = {
  lives: 1,
  startingRerolls: 1,
  rerollEveryWins: 5,
  rollMode: "champion",
  fairRotation: false,
};

export interface NuzlockeGame {
  id: string;
  championKey: number;
  lane: Lane | null;
  result: GameResult;
  at: number;
}

export interface Draw {
  championKey: number;
  lane: Lane | null;
}

export interface NuzlockeRun {
  id: string;
  name: string;
  createdAt: number;
  rules: NuzlockeRules;
  activeLanes: Lane[];
  /** Champions left out of the run (not owned, banned by the player…). */
  excluded: number[];
  /** Extra lives granted by hand, e.g. to fix a misclick. */
  bonusLives: Record<number, number>;
  games: NuzlockeGame[];
  rerollsUsed: number;
  current: Draw | null;
}

export function createRun(input: { id: string; name: string; rules: NuzlockeRules; now: number; excluded?: number[] }): NuzlockeRun {
  return {
    id: input.id,
    name: input.name,
    createdAt: input.now,
    rules: input.rules,
    activeLanes: [...LANES],
    excluded: input.excluded ?? [],
    bonusLives: {},
    games: [],
    rerollsUsed: 0,
    current: null,
  };
}

export const lossesOf = (run: NuzlockeRun, key: number) =>
  run.games.reduce((n, g) => n + (g.championKey === key && g.result === "loss" ? 1 : 0), 0);

export const livesLeft = (run: NuzlockeRun, key: number) =>
  run.rules.lives + (run.bonusLives[key] ?? 0) - lossesOf(run, key);

export const isDead = (run: NuzlockeRun, key: number) => livesLeft(run, key) <= 0;

export const isExcluded = (run: NuzlockeRun, key: number) => run.excluded.includes(key);

export function winsOf(run: NuzlockeRun): number {
  return run.games.filter((g) => g.result === "win").length;
}

export function rerollsAvailable(run: NuzlockeRun): number {
  const earned = run.rules.rerollEveryWins > 0 ? Math.floor(winsOf(run) / run.rules.rerollEveryWins) : 0;
  return Math.max(0, run.rules.startingRerolls + earned - run.rerollsUsed);
}

/** Alive, not excluded champions that play `lane` (or any active lane). */
export function eligibleChampions(run: NuzlockeRun, champions: Champion[], lane?: Lane): Champion[] {
  return champions.filter((c) => {
    if (isExcluded(run, c.key) || isDead(run, c.key)) return false;
    return lane ? c.lanes.includes(lane) : c.lanes.some((l) => run.activeLanes.includes(l));
  });
}

/** Champions still in the run, whatever lanes are active. */
export function aliveChampions(run: NuzlockeRun, champions: Champion[]): Champion[] {
  return champions.filter((c) => !isExcluded(run, c.key) && !isDead(run, c.key));
}

function gamesPlayed(run: NuzlockeRun): Map<number, number> {
  const counts = new Map<number, number>();
  for (const g of run.games) counts.set(g.championKey, (counts.get(g.championKey) ?? 0) + 1);
  return counts;
}

/** Draws the next champion (and lane in lane mode). `avoid` is skipped when there is any other choice. */
export function draw(run: NuzlockeRun, champions: Champion[], rng: Rng, avoid?: number): Draw | null {
  const withoutAvoided = (pool: Champion[]) => {
    const rest = pool.filter((c) => c.key !== avoid);
    return rest.length > 0 ? rest : pool;
  };

  let lane: Lane | null = null;
  let pool: Champion[];
  if (run.rules.rollMode === "lane") {
    const lanes = run.activeLanes.filter((l) => eligibleChampions(run, champions, l).length > 0);
    if (lanes.length === 0) return null;
    lane = pick(lanes, rng);
    pool = eligibleChampions(run, champions, lane);
  } else {
    pool = eligibleChampions(run, champions);
  }
  if (pool.length === 0) return null;
  pool = withoutAvoided(pool);

  if (run.rules.fairRotation) {
    const played = gamesPlayed(run);
    const least = Math.min(...pool.map((c) => played.get(c.key) ?? 0));
    pool = pool.filter((c) => (played.get(c.key) ?? 0) === least);
  }
  return { championKey: pick(pool, rng).key, lane };
}

export function roll(run: NuzlockeRun, champions: Champion[], rng: Rng): NuzlockeRun {
  return { ...run, current: draw(run, champions, rng) };
}

/** Spends a reroll to replace the current draw. Returns the run unchanged if none is left. */
export function reroll(run: NuzlockeRun, champions: Champion[], rng: Rng): NuzlockeRun {
  if (!run.current || rerollsAvailable(run) <= 0) return run;
  const next = draw(run, champions, rng, run.current.championKey);
  if (!next) return run;
  return { ...run, current: next, rerollsUsed: run.rerollsUsed + 1 };
}

export function recordGame(run: NuzlockeRun, result: GameResult, ctx: { id: string; now: number }): NuzlockeRun {
  if (!run.current) return run;
  const game: NuzlockeGame = { id: ctx.id, championKey: run.current.championKey, lane: run.current.lane, result, at: ctx.now };
  return { ...run, games: [...run.games, game], current: null };
}

/** Removes the last recorded game and puts its champion back as the current draw. */
export function undoLastGame(run: NuzlockeRun): NuzlockeRun {
  const last = run.games.at(-1);
  if (!last) return run;
  return { ...run, games: run.games.slice(0, -1), current: { championKey: last.championKey, lane: last.lane } };
}

export function toggleLane(run: NuzlockeRun, lane: Lane): NuzlockeRun {
  const active = run.activeLanes.includes(lane)
    ? run.activeLanes.filter((l) => l !== lane)
    : LANES.filter((l) => l === lane || run.activeLanes.includes(l));
  return { ...run, activeLanes: active };
}

export function toggleExcluded(run: NuzlockeRun, key: number): NuzlockeRun {
  const excluded = run.excluded.includes(key) ? run.excluded.filter((k) => k !== key) : [...run.excluded, key];
  const current = run.current?.championKey === key ? null : run.current;
  return { ...run, excluded, current };
}

/** Gives a dead champion one more life. */
export function revive(run: NuzlockeRun, key: number): NuzlockeRun {
  const missing = Math.max(1, 1 - livesLeft(run, key));
  return { ...run, bonusLives: { ...run.bonusLives, [key]: (run.bonusLives[key] ?? 0) + missing } };
}

export interface GraveEntry {
  championKey: number;
  diedAt: number;
  wins: number;
  losses: number;
}

export interface RunStats {
  games: number;
  wins: number;
  losses: number;
  winrate: number;
  streak: { result: GameResult; count: number } | null;
  bestWinStreak: number;
  alive: number;
  dead: number;
  inRun: number;
  graveyard: GraveEntry[];
  mostPlayed: { championKey: number; games: number } | null;
}

export function computeStats(run: NuzlockeRun, champions: Champion[]): RunStats {
  const wins = winsOf(run);
  const games = run.games.length;
  let streak: RunStats["streak"] = null;
  let best = 0;
  let current = 0;
  for (const g of run.games) {
    streak = streak && streak.result === g.result ? { result: g.result, count: streak.count + 1 } : { result: g.result, count: 1 };
    current = g.result === "win" ? current + 1 : 0;
    best = Math.max(best, current);
  }

  const inRun = champions.filter((c) => !isExcluded(run, c.key));
  const graveyard: GraveEntry[] = inRun
    .filter((c) => isDead(run, c.key))
    .map((c) => {
      const own = run.games.filter((g) => g.championKey === c.key);
      return {
        championKey: c.key,
        diedAt: own.filter((g) => g.result === "loss").at(-1)?.at ?? run.createdAt,
        wins: own.filter((g) => g.result === "win").length,
        losses: own.filter((g) => g.result === "loss").length,
      };
    })
    .sort((a, b) => b.diedAt - a.diedAt);

  const played = [...gamesPlayed(run).entries()].sort((a, b) => b[1] - a[1]);
  return {
    games,
    wins,
    losses: games - wins,
    winrate: games ? wins / games : 0,
    streak,
    bestWinStreak: best,
    alive: inRun.length - graveyard.length,
    dead: graveyard.length,
    inRun: inRun.length,
    graveyard,
    mostPlayed: played.length ? { championKey: played[0][0], games: played[0][1] } : null,
  };
}
