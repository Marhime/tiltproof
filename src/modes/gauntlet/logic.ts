// Gauntlet: go through a list of champions one game at a time. In "win required"
// mode a champion stays until you beat a game with it. Progress is derived from
// the attempts, so undo is just dropping the last one.
import { shuffle, type Rng } from "@/lib/random";
import type { Champion, ChampionTag, Lane } from "@/lib/types";

export type GauntletPool = { kind: "all" } | { kind: "tag"; tag: ChampionTag } | { kind: "lane"; lane: Lane };
export type GauntletOrder = "random" | "alphabetical";

export interface GauntletConfig {
  pool: GauntletPool;
  order: GauntletOrder;
  winRequired: boolean;
}

export interface GauntletAttempt {
  championKey: number;
  result: "win" | "loss";
  at: number;
}

export interface GauntletRun {
  id: string;
  name: string;
  createdAt: number;
  config: GauntletConfig;
  /** Champion keys in play order, fixed at creation. */
  order: number[];
  attempts: GauntletAttempt[];
}

export function poolChampions(champions: Champion[], pool: GauntletPool): Champion[] {
  switch (pool.kind) {
    case "all":
      return champions;
    case "tag":
      return champions.filter((c) => c.tags.includes(pool.tag));
    case "lane":
      return champions.filter((c) => c.lanes.includes(pool.lane));
  }
}

export function createGauntlet(input: { id: string; name: string; config: GauntletConfig; champions: Champion[]; now: number; rng: Rng }): GauntletRun {
  const pool = poolChampions(input.champions, input.config.pool);
  const ordered =
    input.config.order === "random" ? shuffle(pool, input.rng) : [...pool].sort((a, b) => a.name.localeCompare(b.name, "fr"));
  return { id: input.id, name: input.name, createdAt: input.now, config: input.config, order: ordered.map((c) => c.key), attempts: [] };
}

/** Index of the current champion in `order` (equals order.length when finished). */
export function progressIndex(run: GauntletRun): number {
  let index = 0;
  for (const a of run.attempts) {
    if (!run.config.winRequired || a.result === "win") index++;
  }
  return Math.min(index, run.order.length);
}

export const currentChampion = (run: GauntletRun): number | null => run.order[progressIndex(run)] ?? null;
export const isFinished = (run: GauntletRun) => progressIndex(run) >= run.order.length;

export function recordAttempt(run: GauntletRun, result: "win" | "loss", now: number): GauntletRun {
  const key = currentChampion(run);
  if (key === null) return run;
  return { ...run, attempts: [...run.attempts, { championKey: key, result, at: now }] };
}

export const undoAttempt = (run: GauntletRun): GauntletRun => ({ ...run, attempts: run.attempts.slice(0, -1) });

export interface GauntletStats {
  done: number;
  total: number;
  games: number;
  wins: number;
  winrate: number;
  /** Champion that needed the most games, in win-required mode. */
  toughest: { championKey: number; attempts: number } | null;
}

export function gauntletStats(run: GauntletRun): GauntletStats {
  const wins = run.attempts.filter((a) => a.result === "win").length;
  const perChampion = new Map<number, number>();
  for (const a of run.attempts) perChampion.set(a.championKey, (perChampion.get(a.championKey) ?? 0) + 1);
  const toughest = [...perChampion.entries()].sort((a, b) => b[1] - a[1])[0];
  return {
    done: progressIndex(run),
    total: run.order.length,
    games: run.attempts.length,
    wins,
    winrate: run.attempts.length ? wins / run.attempts.length : 0,
    toughest: toughest && toughest[1] > 1 ? { championKey: toughest[0], attempts: toughest[1] } : null,
  };
}

/** Per-champion outcome for the progress list. */
export function championStatus(run: GauntletRun, key: number): "done" | "current" | "todo" {
  const index = run.order.indexOf(key);
  const progress = progressIndex(run);
  if (index < progress) return "done";
  return index === progress ? "current" : "todo";
}
