import { describe, expect, it } from "vitest";
import { cdragonAsset } from "@/lib/assets";
import { parseChampionDetail } from "@/lib/ddragon-parse";
import { stripTags } from "@/lib/text";
import { braveryData, byName, champions, rawAhri } from "./fixtures";

describe("Data Dragon parsing", () => {
  it("keeps every champion with lanes from the wiki table", () => {
    expect(champions).toHaveLength(173);
    expect(byName("Ahri")).toMatchObject({ key: 103, id: "Ahri", lanes: ["MIDDLE"], lanesInferred: false });
    expect(byName("Pantheon").lanes).toEqual(["TOP", "JUNGLE", "MIDDLE", "SUPPORT"]);
    expect(byName("Wukong").id).toBe("MonkeyKing");
  });

  it("guesses lanes from the class for champions missing from the wiki", () => {
    expect(byName("Yunara")).toMatchObject({ lanes: ["BOTTOM"], lanesInferred: true });
    expect(byName("Zaahen")).toMatchObject({ lanes: ["TOP"], lanesInferred: true });
    expect(champions.filter((c) => c.lanesInferred).map((c) => c.name).sort()).toEqual(["Locke", "Yunara", "Zaahen"]);
  });

  it("keeps only finished Summoner's Rift items", () => {
    const ids = braveryData.items.map((i) => i.id);
    expect(braveryData.items).toHaveLength(105);
    expect(ids).toContain(3089);
    // component, consumable, mode copy, Ornn upgrade, ARAM-only
    for (const excluded of [1036, 2003, 323003, 7001, 4403]) expect(ids).not.toContain(excluded);
    expect(braveryData.boots.map((b) => b.id)).toEqual([3168, 3170, 3171, 3173, 3174, 3175]);
  });

  it("keeps the nine Summoner's Rift spells", () => {
    expect(braveryData.summoners.map((s) => s.id)).toEqual([
      "SummonerBoost", "SummonerExhaust", "SummonerFlash", "SummonerHaste", "SummonerHeal",
      "SummonerSmite", "SummonerTeleport", "SummonerDot", "SummonerBarrier",
    ]);
  });

  it("parses rune trees", () => {
    expect(braveryData.styles.map((s) => s.key)).toEqual(["Domination", "Inspiration", "Precision", "Resolve", "Sorcery"]);
    expect(braveryData.styles.every((s) => s.slots.length === 4)).toBe(true);
  });

  it("parses a champion detail page", () => {
    const ahri = parseChampionDetail(rawAhri);
    expect(ahri.spells.map((s) => s.id)).toEqual(["AhriQ", "AhriW", "AhriE", "AhriR"]);
    expect(ahri.spells[3].cooldown).toBe("140/120/100");
  });
});

describe("helpers", () => {
  it("strips Riot rich text", () => {
    expect(stripTags("Dégâts <magicDamage>80</magicDamage><br>Soin")).toBe("Dégâts 80\nSoin");
  });

  it("maps CommunityDragon asset paths", () => {
    expect(cdragonAsset("/lol-game-data/assets/v1/perk-images/StatMods/StatModsTenacityIcon.png")).toBe(
      "https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/perk-images/statmods/statmodstenacityicon.png",
    );
  });
});
