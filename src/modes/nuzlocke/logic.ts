// Nuzlocke with captures, Pokémon style (after Splinter's "NuzLoL" concept):
// - start with a starter picked among a few offers;
// - every champion has one life: a loss kills the champion you played;
// - win a capture round and you capture one of the champions you killed
//   (a wheel weighted by kills), with the build archetype its player had;
// - 6 champions in the team, the rest wait in the PC;
// - obedience: too many games in a row with the same champion and it refuses to play;
// - neglect: a team member left on the bench too long gets unhappy, then leaves;
// - a game where you could not play a team member (ban) is void: it changes nothing.
// Every function is pure and returns a new run.
import { pick, sample, type Rng } from "@/lib/random";
import type { Champion, ChampionTag, Lane } from "@/lib/types";

export type CaptureTrigger = "lp" | "wins";
export type CaptureWeighting = "kills" | "uniform";
export type GameResult = "win" | "loss" | "void";

export interface NuzlockeRules {
  /** Every placement game is a capture round. */
  placementGames: number;
  captureFirstGame: boolean;
  /** After placements: one capture round every `lpPerCapture` LP, or every `winsPerCapture` wins. */
  captureTrigger: CaptureTrigger;
  lpPerCapture: number;
  winsPerCapture: number;
  teamSize: number;
  /** Games in a row with the same champion before it disobeys (0 = off). */
  obedienceLimit: number;
  /** Games on the bench before a team member is unhappy, then leaves (0 = off). */
  neglectWarning: number;
  neglectLeave: number;
  captureWeighting: CaptureWeighting;
  starterChoices: number;
  starterRerolls: number;
}

export const DEFAULT_RULES: NuzlockeRules = {
  placementGames: 5,
  captureFirstGame: true,
  captureTrigger: "lp",
  lpPerCapture: 100,
  winsPerCapture: 3,
  teamSize: 6,
  obedienceLimit: 5,
  neglectWarning: 6,
  neglectLeave: 10,
  captureWeighting: "kills",
  starterChoices: 3,
  starterRerolls: 1,
};

export interface Member {
  uid: string;
  championKey: number;
  nickname: string;
  /** Build archetype the champion must be played with ("AP burst", "Tank"…). */
  build: string;
  lane: Lane | null;
  origin: "starter" | "capture";
  joinedAt: number;
  place: "team" | "pc";
  /** Played-game count when the member last entered the team (for neglect). */
  teamSince: number;
  fate: { kind: "dead" | "gone"; at: number } | null;
}

export interface KillEntry {
  championKey: number;
  kills: number;
}

export interface NuzlockeGame {
  id: string;
  at: number;
  /** null for a void game. */
  memberUid: string | null;
  result: GameResult;
  /** LP won or lost, when the player notes it. */
  lp: number | null;
  captureRound: boolean;
  kills: KillEntry[];
  capturedUid: string | null;
}

export type LogKind = "start" | "win" | "loss" | "void" | "capture" | "no-capture" | "leave" | "to-team" | "to-pc";

export interface LogEntry {
  at: number;
  kind: LogKind;
  championKey?: number;
  nickname?: string;
}

export interface StarterOffer {
  championKey: number;
  lane: Lane;
  build: string;
}

export interface NuzlockeRun {
  id: string;
  name: string;
  createdAt: number;
  rules: NuzlockeRules;
  phase: "starter" | "playing";
  starterOffers: StarterOffer[];
  starterRerollsUsed: number;
  members: Member[];
  games: NuzlockeGame[];
  log: LogEntry[];
  /** State before the last recorded game, for a one-step undo. */
  previous: Omit<NuzlockeRun, "previous"> | null;
}

// --- Builds -------------------------------------------------------------------

export const BUILD_SUGGESTIONS: Record<ChampionTag, string[]> = {
  Mage: ["AP burst", "AP poke", "AP sustain"],
  Assassin: ["Létalité", "AP burst"],
  Fighter: ["Bruiser", "Létalité", "Tank"],
  Tank: ["Tank", "Tank AP"],
  Marksman: ["Crit", "On-hit", "Létalité"],
  Support: ["Enchanteur", "Tank support", "AP poke"],
};

export const ALL_BUILDS = [...new Set(Object.values(BUILD_SUGGESTIONS).flat())];

export function suggestBuild(champion: Champion, rng: Rng): string {
  const options = BUILD_SUGGESTIONS[champion.tags[0]] ?? ALL_BUILDS;
  return pick(options, rng);
}

// --- Run setup ------------------------------------------------------------------

export function rollStarterOffers(champions: Champion[], count: number, rng: Rng): StarterOffer[] {
  return sample(champions, count, rng).map((c) => ({ championKey: c.key, lane: pick(c.lanes, rng), build: suggestBuild(c, rng) }));
}

export function createRun(input: { id: string; name: string; rules: NuzlockeRules; now: number; champions: Champion[]; rng: Rng }): NuzlockeRun {
  return {
    id: input.id,
    name: input.name,
    createdAt: input.now,
    rules: input.rules,
    phase: "starter",
    starterOffers: rollStarterOffers(input.champions, input.rules.starterChoices, input.rng),
    starterRerollsUsed: 0,
    members: [],
    games: [],
    log: [],
    previous: null,
  };
}

export const starterRerollsLeft = (run: NuzlockeRun) => Math.max(0, run.rules.starterRerolls - run.starterRerollsUsed);

export function rerollStarters(run: NuzlockeRun, champions: Champion[], rng: Rng): NuzlockeRun {
  if (run.phase !== "starter" || starterRerollsLeft(run) <= 0) return run;
  return { ...run, starterOffers: rollStarterOffers(champions, run.rules.starterChoices, rng), starterRerollsUsed: run.starterRerollsUsed + 1 };
}

export function chooseStarter(run: NuzlockeRun, offer: StarterOffer, input: { uid: string; nickname: string; build: string; now: number }): NuzlockeRun {
  if (run.phase !== "starter") return run;
  const member: Member = {
    uid: input.uid,
    championKey: offer.championKey,
    nickname: input.nickname,
    build: input.build,
    lane: offer.lane,
    origin: "starter",
    joinedAt: input.now,
    place: "team",
    teamSince: 0,
    fate: null,
  };
  return {
    ...run,
    phase: "playing",
    starterOffers: [],
    members: [member],
    log: [{ at: input.now, kind: "start", championKey: member.championKey, nickname: member.nickname }],
  };
}

// --- Reading the run ---------------------------------------------------------------

export const playedGames = (run: NuzlockeRun) => run.games.filter((g) => g.result !== "void");
export const isAlive = (m: Member) => m.fate === null;
export const teamOf = (run: NuzlockeRun) => run.members.filter((m) => isAlive(m) && m.place === "team");
export const pcOf = (run: NuzlockeRun) => run.members.filter((m) => isAlive(m) && m.place === "pc");
export const graveyardOf = (run: NuzlockeRun) => run.members.filter((m) => m.fate?.kind === "dead");
export const goneOf = (run: NuzlockeRun) => run.members.filter((m) => m.fate?.kind === "gone");
export const memberByUid = (run: NuzlockeRun, uid: string | null) => run.members.find((m) => m.uid === uid);

export const isOver = (run: NuzlockeRun) => run.phase === "playing" && !run.members.some(isAlive);

export function winsOf(run: NuzlockeRun, uid: string): number {
  return run.games.filter((g) => g.memberUid === uid && g.result === "win").length;
}

/** Level 1 when captured, +1 per win. */
export const levelOf = (run: NuzlockeRun, uid: string) => 1 + winsOf(run, uid);

/** Games in a row (ignoring void ones) ending with the last game, played with this member. */
export function streakWith(run: NuzlockeRun, uid: string): number {
  const played = playedGames(run);
  let count = 0;
  for (let i = played.length - 1; i >= 0 && played[i].memberUid === uid; i--) count++;
  return count;
}

export function disobeys(run: NuzlockeRun, uid: string): boolean {
  return run.rules.obedienceLimit > 0 && streakWith(run, uid) >= run.rules.obedienceLimit;
}

/** Played games since the member last played or entered the team. */
export function benchedFor(run: NuzlockeRun, member: Member): number {
  const played = playedGames(run);
  let last = -1;
  played.forEach((g, i) => {
    if (g.memberUid === member.uid) last = i;
  });
  return played.length - Math.max(last + 1, member.teamSince);
}

export type Mood = "happy" | "unhappy";

export function moodOf(run: NuzlockeRun, member: Member): Mood {
  const w = run.rules.neglectWarning;
  return member.place === "team" && w > 0 && benchedFor(run, member) >= w ? "unhappy" : "happy";
}

/** Games left before an unhappy member leaves, or null when it is not at risk. */
export function gamesBeforeLeaving(run: NuzlockeRun, member: Member): number | null {
  if (run.rules.neglectLeave <= 0 || member.place !== "team") return null;
  return Math.max(0, run.rules.neglectLeave - benchedFor(run, member));
}

/** Team members can play unless they disobey; obedience is waived when they are the only champion left alive. */
export function canPlay(run: NuzlockeRun, member: Member): boolean {
  if (!isAlive(member) || member.place !== "team") return false;
  return !disobeys(run, member.uid) || run.members.filter(isAlive).length === 1;
}

// --- Capture rounds -------------------------------------------------------------------

export interface CaptureStatus {
  /** The next game is a capture round. */
  ready: boolean;
  placementPlayed: number;
  inPlacements: boolean;
  /** After placements, in LP mode: LP progress (peak) and LP missing before the next round. */
  lpProgress: number;
  lpMissing: number | null;
  /** In wins mode: wins missing before the next round. */
  winsMissing: number | null;
}

export function captureStatus(run: NuzlockeRun): CaptureStatus {
  const r = run.rules;
  const played = playedGames(run);
  const n = played.length;
  if (n < r.placementGames) {
    return { ready: n > 0 || r.captureFirstGame, placementPlayed: n, inPlacements: true, lpProgress: 0, lpMissing: null, winsMissing: null };
  }
  const after = played.slice(r.placementGames);
  const used = after.filter((g) => g.captureRound).length;
  if (r.captureTrigger === "lp") {
    let total = 0;
    let peak = 0;
    for (const g of after) {
      total += g.lp ?? 0;
      peak = Math.max(peak, total);
    }
    const step = Math.max(1, r.lpPerCapture);
    const earned = Math.floor(peak / step);
    const ready = earned > used;
    return { ready, placementPlayed: n, inPlacements: false, lpProgress: total, lpMissing: ready ? 0 : (used + 1) * step - peak, winsMissing: null };
  }
  const wins = after.filter((g) => g.result === "win").length;
  const step = Math.max(1, r.winsPerCapture);
  const ready = Math.floor(wins / step) > used;
  return { ready, placementPlayed: n, inPlacements: false, lpProgress: 0, lpMissing: null, winsMissing: ready ? 0 : (used + 1) * step - wins };
}

export interface CaptureCandidate {
  championKey: number;
  weight: number;
}

/** Killed champions that can be captured: not already alive in the team or the PC. */
export function captureCandidates(run: NuzlockeRun, kills: KillEntry[], weighting: CaptureWeighting): CaptureCandidate[] {
  const owned = new Set(run.members.filter(isAlive).map((m) => m.championKey));
  return kills
    .filter((k) => k.kills > 0 && !owned.has(k.championKey))
    .map((k) => ({ championKey: k.championKey, weight: weighting === "kills" ? k.kills : 1 }));
}

export function drawCapture(candidates: CaptureCandidate[], rng: Rng): number | null {
  const total = candidates.reduce((s, c) => s + c.weight, 0);
  if (total <= 0) return null;
  let roll = rng() * total;
  for (const c of candidates) {
    roll -= c.weight;
    if (roll < 0) return c.championKey;
  }
  return candidates.at(-1)!.championKey;
}

// --- Recording games ---------------------------------------------------------------------

export interface GameInput {
  memberUid: string | null;
  result: GameResult;
  lp: number | null;
  kills: KillEntry[];
  capture: { uid: string; championKey: number; nickname: string; build: string; lane: Lane | null } | null;
}

export function recordGame(run: NuzlockeRun, input: GameInput, ctx: { id: string; now: number }): NuzlockeRun {
  const { previous: _ignored, ...snapshot } = run;
  void _ignored;
  const isVoid = input.result === "void";
  const member = memberByUid(run, input.memberUid);
  if (!isVoid && (!member || !canPlay(run, member))) return run;

  const captureRound = !isVoid && captureStatus(run).ready;
  const at = ctx.now;
  let members = run.members;
  const log: LogEntry[] = [...run.log];
  let capturedUid: string | null = null;

  if (isVoid) {
    log.push({ at, kind: "void" });
  } else if (input.result === "loss") {
    members = members.map((m) => (m.uid === member!.uid ? { ...m, fate: { kind: "dead" as const, at } } : m));
    log.push({ at, kind: "loss", championKey: member!.championKey, nickname: member!.nickname });
  } else {
    log.push({ at, kind: "win", championKey: member!.championKey, nickname: member!.nickname });
  }

  if (captureRound && input.result === "win" && input.capture) {
    const c = input.capture;
    const teamCount = members.filter((m) => isAlive(m) && m.place === "team").length;
    const place = teamCount < run.rules.teamSize ? "team" : "pc";
    const played = playedGames(run).length + 1;
    members = [
      ...members,
      { uid: c.uid, championKey: c.championKey, nickname: c.nickname, build: c.build, lane: c.lane, origin: "capture", joinedAt: at, place, teamSince: played, fate: null },
    ];
    capturedUid = c.uid;
    log.push({ at, kind: "capture", championKey: c.championKey, nickname: c.nickname });
  } else if (captureRound) {
    log.push({ at, kind: "no-capture" });
  }

  const game: NuzlockeGame = {
    id: ctx.id,
    at,
    memberUid: isVoid ? null : member!.uid,
    result: input.result,
    lp: isVoid ? null : input.lp,
    captureRound,
    kills: captureRound ? input.kills : [],
    capturedUid,
  };
  let next: NuzlockeRun = { ...run, members, games: [...run.games, game], log, previous: snapshot };

  // Neglect: bench-warmers past the limit leave the team for good.
  if (!isVoid && run.rules.neglectLeave > 0) {
    const leaving = next.members.filter((m) => isAlive(m) && m.place === "team" && benchedFor(next, m) >= run.rules.neglectLeave);
    if (leaving.length) {
      const ids = new Set(leaving.map((m) => m.uid));
      next = {
        ...next,
        members: next.members.map((m) => (ids.has(m.uid) ? { ...m, fate: { kind: "gone" as const, at } } : m)),
        log: [...next.log, ...leaving.map((m) => ({ at, kind: "leave" as const, championKey: m.championKey, nickname: m.nickname }))],
      };
    }
  }
  return next;
}

export function undo(run: NuzlockeRun): NuzlockeRun {
  return run.previous ? { ...run.previous, previous: null } : run;
}

// --- Team management -------------------------------------------------------------------------

export function moveMember(run: NuzlockeRun, uid: string, place: "team" | "pc", now: number): NuzlockeRun {
  const member = memberByUid(run, uid);
  if (!member || !isAlive(member) || member.place === place) return run;
  if (place === "team" && teamOf(run).length >= run.rules.teamSize) return run;
  const teamSince = place === "team" ? playedGames(run).length : member.teamSince;
  return {
    ...run,
    members: run.members.map((m) => (m.uid === uid ? { ...m, place, teamSince } : m)),
    log: [...run.log, { at: now, kind: place === "team" ? "to-team" : "to-pc", championKey: member.championKey, nickname: member.nickname }],
  };
}

export function editMember(run: NuzlockeRun, uid: string, patch: Partial<Pick<Member, "nickname" | "build" | "lane">>): NuzlockeRun {
  return { ...run, members: run.members.map((m) => (m.uid === uid ? { ...m, ...patch } : m)) };
}

// --- Stats -----------------------------------------------------------------------------------------

export interface RunStats {
  games: number;
  wins: number;
  losses: number;
  voids: number;
  winrate: number;
  streak: { result: "win" | "loss"; count: number } | null;
  bestWinStreak: number;
  captures: number;
  deaths: number;
  departures: number;
  lp: number;
}

export function computeStats(run: NuzlockeRun): RunStats {
  const played = playedGames(run);
  const wins = played.filter((g) => g.result === "win").length;
  let streak: RunStats["streak"] = null;
  let best = 0;
  let current = 0;
  for (const g of played) {
    const result = g.result as "win" | "loss";
    streak = streak && streak.result === result ? { result, count: streak.count + 1 } : { result, count: 1 };
    current = result === "win" ? current + 1 : 0;
    best = Math.max(best, current);
  }
  return {
    games: played.length,
    wins,
    losses: played.length - wins,
    voids: run.games.length - played.length,
    winrate: played.length ? wins / played.length : 0,
    streak,
    bestWinStreak: best,
    captures: run.members.filter((m) => m.origin === "capture").length,
    deaths: graveyardOf(run).length,
    departures: goneOf(run).length,
    lp: played.reduce((s, g) => s + (g.lp ?? 0), 0),
  };
}
