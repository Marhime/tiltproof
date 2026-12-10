import { describe, expect, it } from "vitest";
import { mulberry32 } from "@/lib/random";
import { decodeBravery, encodeBravery, rerollPart, rollBravery, DEFAULT_OPTIONS } from "@/modes/bravery/logic";
import { CHALLENGES } from "@/modes/challenges/data";
import { completedLines, createCard, DEFAULT_FILTER, drawChallenges, toggleCell } from "@/modes/challenges/logic";
import { createGauntlet, currentChampion, gauntletStats, isFinished, recordAttempt, undoAttempt } from "@/modes/gauntlet/logic";
import { decodeRoulette, encodeRoulette, respinPlayer, spin } from "@/modes/roulette/logic";
import { braveryData, byName, champions } from "./fixtures";

describe("ultimate bravery", () => {
  it("builds a complete, valid loadout", () => {
    for (let seed = 1; seed <= 200; seed++) {
      const r = rollBravery(braveryData, DEFAULT_OPTIONS, mulberry32(seed));
      const champ = champions.find((c) => c.key === r.championKey)!;
      expect(champ.lanes).toContain(r.lane);
      expect(new Set(r.summoners).size).toBe(2);
      expect(r.summoners.includes("SummonerSmite")).toBe(r.lane === "JUNGLE");
      expect(new Set(r.items).size).toBe(6);
      expect(r.runes.primaryStyle).not.toBe(r.runes.secondaryStyle);
      expect(r.runes.primary).toHaveLength(4);
      expect(r.runes.secondary).toHaveLength(2);
      expect(r.runes.shards).toHaveLength(3);
    }
  });

  it("gives Cassiopeia six legendaries and no boots", () => {
    const data = { ...braveryData, champions: [byName("Cassiopeia")] };
    const r = rollBravery(data, { ...DEFAULT_OPTIONS, lane: "MIDDLE" }, mulberry32(4));
    const bootIds = braveryData.boots.map((b) => b.id);
    expect(r.items.some((id) => bootIds.includes(id))).toBe(false);
    expect(r.items).toHaveLength(6);
  });

  it("keeps mages on AP or tank items in coherent mode", () => {
    const data = { ...braveryData, champions: [byName("Lux")] };
    for (let seed = 1; seed <= 50; seed++) {
      const r = rollBravery(data, { ...DEFAULT_OPTIONS, lane: "MIDDLE", coherentBuild: true }, mulberry32(seed));
      for (const id of r.items.slice(1)) {
        const item = braveryData.items.find((i) => i.id === id)!;
        const ad = ["Damage", "CriticalStrike", "AttackSpeed", "ArmorPenetration"].some((t) => item.tags.includes(t));
        expect(!ad || item.tags.includes("SpellDamage")).toBe(true);
      }
    }
  });

  it("forces Flash when asked and redraws one part at a time", () => {
    const options = { ...DEFAULT_OPTIONS, alwaysFlash: true };
    const r = rollBravery(braveryData, options, mulberry32(11));
    expect(r.summoners).toContain("SummonerFlash");
    const next = rerollPart(r, "runes", braveryData, options, mulberry32(12));
    expect(next.items).toEqual(r.items);
    expect(next.championKey).toBe(r.championKey);
  });

  it("round-trips through a share link and rejects tampered ones", () => {
    const r = rollBravery(braveryData, DEFAULT_OPTIONS, mulberry32(21));
    expect(decodeBravery(encodeBravery(r), braveryData)).toEqual(r);
    expect(decodeBravery(encodeBravery({ ...r, items: [999999] }), braveryData)).toBeNull();
    expect(decodeBravery("c=abc", braveryData)).toBeNull();
  });
});

describe("gauntlet", () => {
  it("advances only on wins when a win is required", () => {
    let run = createGauntlet({
      id: "g", name: "Mages", now: 0, rng: mulberry32(1), champions,
      config: { pool: { kind: "tag", tag: "Mage" }, order: "alphabetical", winRequired: true },
    });
    expect(run.order.length).toBe(champions.filter((c) => c.tags.includes("Mage")).length);
    const first = currentChampion(run);
    run = recordAttempt(run, "loss", 1);
    expect(currentChampion(run)).toBe(first);
    run = recordAttempt(run, "win", 2);
    expect(currentChampion(run)).toBe(run.order[1]);
    run = undoAttempt(run);
    expect(currentChampion(run)).toBe(first);
    expect(gauntletStats(run)).toMatchObject({ done: 0, games: 1, wins: 0 });
  });

  it("finishes after one game per champion otherwise", () => {
    let run = createGauntlet({
      id: "g", name: "Supports", now: 0, rng: mulberry32(2), champions,
      config: { pool: { kind: "lane", lane: "SUPPORT" }, order: "random", winRequired: false },
    });
    for (let i = 0; i < run.order.length; i++) run = recordAttempt(run, i % 2 ? "win" : "loss", i);
    expect(isFinished(run)).toBe(true);
    expect(recordAttempt(run, "win", 99)).toBe(run);
  });
});

describe("challenges", () => {
  it("never draws two challenges from the same group", () => {
    for (let seed = 1; seed <= 100; seed++) {
      const picked = drawChallenges(3, DEFAULT_FILTER, mulberry32(seed));
      const groups = picked.map((c) => c.group).filter(Boolean);
      expect(new Set(groups).size).toBe(groups.length);
      expect(picked).toHaveLength(3);
    }
  });

  it("respects category and difficulty filters", () => {
    const picked = drawChallenges(5, { categories: ["fun"], maxDifficulty: 1 }, mulberry32(3));
    expect(picked.every((c) => c.category === "fun" && c.difficulty === 1)).toBe(true);
  });

  it("detects bingo lines", () => {
    let card = createCard({ id: "b", size: 3, filter: DEFAULT_FILTER, now: 0, rng: mulberry32(1) })!;
    expect(new Set(card.cells.map((c) => c.challengeId)).size).toBe(9);
    for (const i of [0, 4, 8]) card = toggleCell(card, i, 1);
    expect(completedLines(card)).toEqual([[0, 4, 8]]);
    card = toggleCell(card, 4, 2);
    expect(completedLines(card)).toEqual([]);
  });

  it("has unique challenge ids", () => {
    expect(new Set(CHALLENGES.map((c) => c.id)).size).toBe(CHALLENGES.length);
  });

  it("refuses a card bigger than the filtered deck", () => {
    expect(createCard({ id: "b", size: 5, filter: { categories: ["hardcore"], maxDifficulty: 3 }, now: 0, rng: mulberry32(1) })).toBeNull();
  });
});

describe("roulette", () => {
  const players = ["Max", "Léa", "Sam", "Ines", "Tom"];

  it("gives five players distinct lanes and champions that play them", () => {
    for (let seed = 1; seed <= 50; seed++) {
      const r = spin(players, champions, { mode: "full", theme: null }, mulberry32(seed));
      expect(new Set(r.assignments.map((a) => a.lane)).size).toBe(5);
      expect(new Set(r.assignments.map((a) => a.championKey)).size).toBe(5);
      for (const a of r.assignments) expect(champions.find((c) => c.key === a.championKey)!.lanes).toContain(a.lane);
    }
  });

  it("applies a class theme", () => {
    const r = spin(players, champions, { mode: "champions", theme: "Tank" }, mulberry32(4));
    for (const a of r.assignments) expect(champions.find((c) => c.key === a.championKey)!.tags).toContain("Tank");
  });

  it("respins one player and shares the result", () => {
    const r = spin(players, champions, { mode: "full", theme: null }, mulberry32(8));
    const next = respinPlayer(r, 2, champions, mulberry32(9));
    expect(next.assignments[2].championKey).not.toBe(r.assignments[2].championKey);
    expect(next.assignments.filter((_, i) => i !== 2)).toEqual(r.assignments.filter((_, i) => i !== 2));
    expect(decodeRoulette(encodeRoulette(next), champions)).toEqual(next);
  });
});
