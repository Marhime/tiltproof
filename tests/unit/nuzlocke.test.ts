import { describe, expect, it } from "vitest";
import { mulberry32 } from "@/lib/random";
import {
  benchedFor,
  canPlay,
  captureCandidates,
  captureStatus,
  chooseStarter,
  computeStats,
  createRun,
  DEFAULT_RULES,
  drawCapture,
  graveyardOf,
  goneOf,
  isOver,
  levelOf,
  moodOf,
  moveMember,
  pcOf,
  recordGame,
  rerollStarters,
  teamOf,
  undo,
  type GameInput,
  type NuzlockeRules,
  type NuzlockeRun,
} from "@/modes/nuzlocke/logic";
import { byName, champions } from "./fixtures";

let seq = 0;
const id = () => `id${seq++}`;

function startRun(rules: Partial<NuzlockeRules> = {}): NuzlockeRun {
  const run = createRun({ id: "r", name: "Test", rules: { ...DEFAULT_RULES, ...rules }, now: 0, champions, rng: mulberry32(1) });
  return chooseStarter(run, run.starterOffers[0], { uid: "starter", nickname: "Mignon", build: "AP burst", now: 1 });
}

const play = (run: NuzlockeRun, uid: string, result: "win" | "loss", extra: Partial<GameInput> = {}) =>
  recordGame(run, { memberUid: uid, result, lp: null, kills: [], capture: null, ...extra }, { id: id(), now: seq });

const capture = (run: NuzlockeRun, uid: string, champion: string, extra: Partial<GameInput> = {}) => {
  const c = byName(champion);
  return play(run, uid, "win", {
    kills: [{ championKey: c.key, kills: 2 }],
    capture: { uid: `cap-${champion}`, championKey: c.key, nickname: champion.toLowerCase(), build: "Bruiser", lane: c.lanes[0] },
    ...extra,
  });
};

describe("starter", () => {
  it("offers distinct champions, with a lane they play, and limited rerolls", () => {
    let run = createRun({ id: "r", name: "T", rules: DEFAULT_RULES, now: 0, champions, rng: mulberry32(3) });
    expect(run.phase).toBe("starter");
    expect(new Set(run.starterOffers.map((o) => o.championKey)).size).toBe(3);
    for (const o of run.starterOffers) expect(champions.find((c) => c.key === o.championKey)!.lanes).toContain(o.lane);
    const first = run.starterOffers;
    run = rerollStarters(run, champions, mulberry32(4));
    expect(run.starterOffers).not.toEqual(first);
    expect(rerollStarters(run, champions, mulberry32(5))).toBe(run);
  });

  it("puts the chosen starter in the team", () => {
    const run = startRun();
    expect(run.phase).toBe("playing");
    expect(teamOf(run).map((m) => m.nickname)).toEqual(["Mignon"]);
    expect(run.log[0].kind).toBe("start");
  });
});

describe("one life and captures", () => {
  it("captures on every placement game, first one included", () => {
    let run = startRun();
    expect(captureStatus(run).ready).toBe(true);
    run = capture(run, "starter", "Sylas");
    expect(teamOf(run).map((m) => m.championKey)).toContain(byName("Sylas").key);
    expect(run.games[0]).toMatchObject({ captureRound: true, capturedUid: "cap-Sylas" });
    expect(levelOf(run, "starter")).toBe(2);
  });

  it("can skip the first game as a capture round", () => {
    const run = startRun({ captureFirstGame: false });
    expect(captureStatus(run).ready).toBe(false);
    expect(captureStatus(play(run, "starter", "win")).ready).toBe(true);
  });

  it("kills the champion on a loss and ends the run when nobody is left", () => {
    let run = capture(startRun(), "starter", "Sylas");
    run = play(run, "cap-Sylas", "loss");
    expect(graveyardOf(run).map((m) => m.uid)).toEqual(["cap-Sylas"]);
    expect(run.log.at(-1)?.kind).toBe("no-capture");
    expect(isOver(run)).toBe(false);
    run = play(run, "starter", "loss");
    expect(isOver(run)).toBe(true);
  });

  it("refuses dead members, and void games change nothing", () => {
    let run = capture(startRun(), "starter", "Sylas");
    run = play(run, "cap-Sylas", "loss");
    expect(play(run, "cap-Sylas", "win")).toBe(run);
    const voided = recordGame(run, { memberUid: null, result: "void", lp: 25, kills: [], capture: null }, { id: "v", now: 99 });
    expect(captureStatus(voided)).toEqual(captureStatus(run));
    expect(computeStats(voided)).toMatchObject({ games: run.games.length, voids: 1 });
  });

  it("moves to a capture every 100 LP after placements", () => {
    let run = startRun({ placementGames: 1, obedienceLimit: 0 });
    run = play(run, "starter", "win");
    expect(captureStatus(run)).toMatchObject({ ready: false, lpMissing: 100 });
    run = play(run, "starter", "win", { lp: 60 });
    run = play(run, "starter", "win", { lp: -20 });
    expect(captureStatus(run)).toMatchObject({ ready: false, lpProgress: 40, lpMissing: 40 });
  });

  it("uses the LP peak so losing then regaining LP does not pay twice", () => {
    let run = startRun({ placementGames: 0, obedienceLimit: 0 });
    run = capture(run, "starter", "Sylas", { lp: 0 }); // no placements: not a capture round
    expect(run.games[0].captureRound).toBe(false);
    run = play(run, "starter", "win", { lp: 70 });
    expect(captureStatus(run).lpMissing).toBe(30);
    run = play(run, "starter", "win", { lp: 40 });
    expect(captureStatus(run).ready).toBe(true);
    run = capture(run, "starter", "Ahri", { lp: 20 });
    expect(run.games.at(-1)!.captureRound).toBe(true);
    run = play(run, "starter", "win", { lp: -50 });
    run = play(run, "starter", "win", { lp: 50 });
    expect(captureStatus(run)).toMatchObject({ ready: false, lpMissing: 70 });
  });

  it("can count wins instead of LP", () => {
    let run = startRun({ placementGames: 0, captureTrigger: "wins", winsPerCapture: 2, obedienceLimit: 0 });
    run = play(run, "starter", "win");
    expect(captureStatus(run)).toMatchObject({ ready: false, winsMissing: 1 });
    run = play(run, "starter", "win");
    expect(captureStatus(run).ready).toBe(true);
  });
});

describe("capture draw", () => {
  it("skips champions already alive in the run and weights by kills", () => {
    const run = capture(startRun(), "starter", "Sylas");
    const kills = [
      { championKey: byName("Sylas").key, kills: 4 },
      { championKey: byName("Ahri").key, kills: 3 },
      { championKey: byName("Vayne").key, kills: 1 },
      { championKey: byName("Jinx").key, kills: 0 },
    ];
    const candidates = captureCandidates(run, kills, "kills");
    expect(candidates).toEqual([
      { championKey: byName("Ahri").key, weight: 3 },
      { championKey: byName("Vayne").key, weight: 1 },
    ]);
    expect(captureCandidates(run, kills, "uniform").every((c) => c.weight === 1)).toBe(true);

    const rng = mulberry32(42);
    const hits = { ahri: 0, vayne: 0 };
    for (let i = 0; i < 4000; i++) {
      if (drawCapture(candidates, rng) === byName("Ahri").key) hits.ahri++;
      else hits.vayne++;
    }
    expect(hits.ahri / 4000).toBeGreaterThan(0.7);
    expect(hits.ahri / 4000).toBeLessThan(0.8);
    expect(drawCapture([], rng)).toBeNull();
  });

  it("lets a dead champion be captured again", () => {
    let run = capture(startRun(), "starter", "Sylas");
    run = play(run, "cap-Sylas", "loss");
    expect(captureCandidates(run, [{ championKey: byName("Sylas").key, kills: 1 }], "kills")).toHaveLength(1);
  });
});

describe("team, obedience and neglect", () => {
  it("sends captures to the PC when the team is full and swaps members", () => {
    let run = startRun({ teamSize: 2, obedienceLimit: 0 });
    run = capture(run, "starter", "Sylas");
    run = capture(run, "starter", "Ahri");
    expect(teamOf(run)).toHaveLength(2);
    expect(pcOf(run).map((m) => m.uid)).toEqual(["cap-Ahri"]);
    expect(moveMember(run, "cap-Ahri", "team", 0)).toBe(run);
    run = moveMember(run, "cap-Sylas", "pc", 0);
    run = moveMember(run, "cap-Ahri", "team", 0);
    expect(teamOf(run).map((m) => m.uid).sort()).toEqual(["cap-Ahri", "starter"]);
  });

  it("disobeys after five games in a row, unless it is the last one alive", () => {
    let run = capture(startRun({ placementGames: 1 }), "starter", "Sylas");
    for (let i = 0; i < 4; i++) run = play(run, "starter", "win");
    const starter = teamOf(run).find((m) => m.uid === "starter")!;
    expect(canPlay(run, starter)).toBe(false);
    run = play(run, "cap-Sylas", "win");
    expect(canPlay(run, teamOf(run).find((m) => m.uid === "starter")!)).toBe(true);

    let solo = startRun({ placementGames: 0 });
    for (let i = 0; i < 6; i++) solo = play(solo, "starter", "win");
    expect(canPlay(solo, teamOf(solo)[0])).toBe(true);
  });

  it("makes a benched member unhappy, then it leaves", () => {
    let run = capture(startRun({ placementGames: 1, obedienceLimit: 0, neglectWarning: 2, neglectLeave: 3 }), "starter", "Sylas");
    const sylas = () => run.members.find((m) => m.uid === "cap-Sylas")!;
    run = play(run, "starter", "win");
    expect(benchedFor(run, sylas())).toBe(1);
    run = play(run, "starter", "win");
    expect(moodOf(run, sylas())).toBe("unhappy");
    run = play(run, "starter", "win");
    expect(goneOf(run).map((m) => m.uid)).toEqual(["cap-Sylas"]);
    expect(run.log.at(-1)).toMatchObject({ kind: "leave", nickname: "sylas" });
  });

  it("does not count bench time spent in the PC", () => {
    let run = capture(startRun({ placementGames: 1, obedienceLimit: 0, neglectWarning: 2, neglectLeave: 3 }), "starter", "Sylas");
    run = moveMember(run, "cap-Sylas", "pc", 0);
    for (let i = 0; i < 5; i++) run = play(run, "starter", "win");
    run = moveMember(run, "cap-Sylas", "team", 0);
    expect(benchedFor(run, run.members.find((m) => m.uid === "cap-Sylas")!)).toBe(0);
  });
});

describe("undo and stats", () => {
  it("undoes the last game, death included", () => {
    let run = capture(startRun(), "starter", "Sylas");
    const before = run;
    run = play(run, "cap-Sylas", "loss");
    run = undo(run);
    expect(run.games).toEqual(before.games);
    expect(graveyardOf(run)).toHaveLength(0);
    expect(undo(run)).toBe(run);
  });

  it("computes the run summary", () => {
    let run = startRun({ obedienceLimit: 0 });
    run = capture(run, "starter", "Sylas", { lp: 20 });
    run = play(run, "starter", "win", { lp: 18 });
    run = play(run, "cap-Sylas", "loss", { lp: -15 });
    expect(computeStats(run)).toMatchObject({ games: 3, wins: 2, losses: 1, captures: 1, deaths: 1, lp: 23, bestWinStreak: 2 });
  });
});
