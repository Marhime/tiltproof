import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseChampions, parseItems, parseRunes, parseSummoners, STAT_SHARDS } from "@/lib/ddragon-parse";
import type { BraveryData } from "@/lib/types";

const dir = join(__dirname, "../../fixtures/ddragon/cdn/16.24.1/data/fr_FR");
const load = (file: string) => JSON.parse(readFileSync(join(dir, file), "utf8"));

export const champions = parseChampions(load("champion.json"));
export const braveryData: BraveryData = {
  version: "16.24.1",
  champions,
  ...parseItems(load("item.json")),
  summoners: parseSummoners(load("summoner.json")),
  styles: parseRunes(load("runesReforged.json")),
  shards: STAT_SHARDS,
};
export const rawAhri = load("champion/Ahri.json");
export const byName = (name: string) => champions.find((c) => c.name === name)!;
