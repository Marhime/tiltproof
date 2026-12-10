import { describe, expect, it } from "vitest";
import { mulberry32 } from "@/lib/random";
import {
  computeStats,
  createRun,
  DEFAULT_RULES,
  draw,
  eligibleChampions,
  isDead,
  livesLeft,
  recordGame,
  reroll,
  rerollsAvailable,
  revive,
  roll,
  toggleExcluded,
  toggleLane,
  undoLastGame,
  type NuzlockeRules,
  type NuzlockeRun,
} from "@/modes/nuzlocke/logic";
import { byName, champions } from "./fixtures";

const newRun = (rules: Partial<NuzlockeRules> = {}) =>
  createRun({ id: "r1", name: "Test", rules: { ...DEFAULT_RULES, ...rules }, now: 0 });

let n = 0;
const play = (run: NuzlockeRun, key: number, result: "win" | "loss") =>
  recordGame({ ...run, current: { championKey: key, lane: null } }, result, { id: `g${n++}`, now: n });

describe("nuzlocke", () => {
  it("kills a champion once its lives are spent", () => {
    const ahri = byName("Ahri").key;
    let run = newRun({ lives: 2 });
    run = play(run, ahri, "loss");
    expect(livesLeft(run, ahri)).toBe(1);
    expect(isDead(run, ahri)).toBe(false);
    run = play(run, ahri, "win");
    run = play(run, ahri, "loss");
    expect(isDead(run, ahri)).toBe(true);
    expect(eligibleChampions(run, champions).some((c) => c.key === ahri)).toBe(false);
  });

  it("only draws alive champions of the active lanes", () => {
    let run = newRun();
    for (const lane of ["TOP", "JUNGLE", "BOTTOM", "SUPPORT"] as const) run = toggleLane(run, lane);
    expect(run.activeLanes).toEqual(["MIDDLE"]);
    const rng = mulberry32(1);
    for (let i = 0; i < 50; i++) {
      const d = draw(run, champions, rng)!;
      expect(champions.find((c) => c.key === d.championKey)!.lanes).toContain("MIDDLE");
    }
  });

  it("draws a lane then a champion for it in lane mode", () => {
    const run = newRun({ rollMode: "lane" });
    const rng = mulberry32(7);
    for (let i = 0; i < 30; i++) {
      const d = draw(run, champions, rng)!;
      expect(d.lane).not.toBeNull();
      expect(champions.find((c) => c.key === d.championKey)!.lanes).toContain(d.lane);
    }
  });

  it("prefers the least played champions with fair rotation", () => {
    let run = newRun({ fairRotation: true });
    for (const c of champions.slice(1)) run = play(run, c.key, "win");
    expect(draw(run, champions, mulberry32(3))!.championKey).toBe(champions[0].key);
  });

  it("earns and spends rerolls", () => {
    let run = newRun({ startingRerolls: 0, rerollEveryWins: 2 });
    expect(rerollsAvailable(run)).toBe(0);
    run = play(run, 1, "win");
    run = play(run, 2, "win");
    expect(rerollsAvailable(run)).toBe(1);
    run = roll(run, champions, mulberry32(5));
    const first = run.current!.championKey;
    run = reroll(run, champions, mulberry32(9));
    expect(run.current!.championKey).not.toBe(first);
    expect(rerollsAvailable(run)).toBe(0);
    expect(reroll(run, champions, mulberry32(9))).toBe(run);
  });

  it("undoes the last game and restores the draw", () => {
    const ahri = byName("Ahri").key;
    let run = play(newRun(), ahri, "loss");
    expect(isDead(run, ahri)).toBe(true);
    run = undoLastGame(run);
    expect(isDead(run, ahri)).toBe(false);
    expect(run.current).toEqual({ championKey: ahri, lane: null });
  });

  it("excludes and revives champions", () => {
    const ahri = byName("Ahri").key;
    let run = toggleExcluded(newRun(), ahri);
    expect(eligibleChampions(run, champions).some((c) => c.key === ahri)).toBe(false);
    run = toggleExcluded(run, ahri);
    run = play(run, ahri, "loss");
    run = revive(run, ahri);
    expect(livesLeft(run, ahri)).toBe(1);
  });

  it("computes streaks and the graveyard", () => {
    let run = newRun();
    run = play(run, 1, "win");
    run = play(run, 2, "win");
    run = play(run, 3, "loss");
    run = play(run, 4, "win");
    const stats = computeStats(run, champions);
    expect(stats).toMatchObject({ games: 4, wins: 3, losses: 1, bestWinStreak: 2, dead: 1, alive: 172 });
    expect(stats.streak).toEqual({ result: "win", count: 1 });
    expect(stats.graveyard[0]).toMatchObject({ championKey: 3, losses: 1 });
  });

  it("returns no draw when nothing is left", () => {
    let run = newRun();
    run = { ...run, excluded: champions.map((c) => c.key) };
    expect(draw(run, champions, mulberry32(1))).toBeNull();
  });
});
