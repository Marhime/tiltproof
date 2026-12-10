// Server-side loaders for Riot's Data Dragon. Results are cached for hours, so
// pages are prerendered and refreshed after each patch without a redeploy.
// DDRAGON_OFFLINE=1 reads the snapshot in fixtures/ddragon instead (tests, CI, offline dev).
import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { cacheLife } from "next/cache";
import { DDRAGON } from "./assets";
import { parseChampions, parseItems, parseRunes, parseSummoners, STAT_SHARDS } from "./ddragon-parse";
import type { BraveryData, GameData } from "./types";

export const LOCALE = "fr_FR";

async function getJSON<T>(path: string): Promise<T> {
  if (process.env.DDRAGON_OFFLINE === "1") {
    const file = join(process.cwd(), "fixtures", "ddragon", ...path.split("/").filter(Boolean));
    return JSON.parse(await readFile(file, "utf8")) as T;
  }
  const res = await fetch(DDRAGON + path);
  if (!res.ok) throw new Error(`Data Dragon ${path} answered ${res.status}`);
  return (await res.json()) as T;
}

export async function getVersion(): Promise<string> {
  "use cache";
  cacheLife("hours");
  const versions = await getJSON<string[]>("/api/versions.json");
  return versions[0];
}

export async function getGameData(): Promise<GameData> {
  "use cache";
  cacheLife("hours");
  const version = await getVersion();
  const champions = parseChampions(await getJSON(`/cdn/${version}/data/${LOCALE}/champion.json`));
  return { version, champions };
}

export async function getBraveryData(): Promise<BraveryData> {
  "use cache";
  cacheLife("hours");
  const { version, champions } = await getGameData();
  const base = `/cdn/${version}/data/${LOCALE}`;
  const [items, summoners, runes] = await Promise.all([
    getJSON<Parameters<typeof parseItems>[0]>(`${base}/item.json`),
    getJSON<Parameters<typeof parseSummoners>[0]>(`${base}/summoner.json`),
    getJSON<Parameters<typeof parseRunes>[0]>(`${base}/runesReforged.json`),
  ]);
  return {
    version,
    champions,
    ...parseItems(items),
    summoners: parseSummoners(summoners),
    styles: parseRunes(runes),
    shards: STAT_SHARDS,
  };
}
