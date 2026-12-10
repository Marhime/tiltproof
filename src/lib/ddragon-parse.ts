// Pure parsers from raw Data Dragon JSON to the app's types. Shared by the
// server loaders and the client-side champion detail fetch, and unit tested.
import { cdragonAsset } from "./assets";
import { resolveLanes } from "./lanes";
import type {
  Champion,
  ChampionDetail,
  ChampionTag,
  Item,
  RuneStyle,
  StatShard,
  SummonerSpell,
} from "./types";

interface RawChampion {
  id: string;
  key: string;
  name: string;
  title: string;
  tags: string[];
  info: { attack: number; defense: number; magic: number; difficulty: number };
}

export function parseChampions(raw: { data: Record<string, RawChampion> }): Champion[] {
  return Object.values(raw.data)
    .map((c) => {
      const key = Number(c.key);
      const tags = c.tags as ChampionTag[];
      const { lanes, inferred } = resolveLanes(key, tags);
      return { key, id: c.id, name: c.name, title: c.title, tags, lanes, lanesInferred: inferred, info: c.info };
    })
    .sort((a, b) => a.name.localeCompare(b.name, "fr"));
}

interface RawItem {
  name: string;
  gold?: { total: number; purchasable: boolean };
  tags?: string[];
  maps?: Record<string, boolean>;
  into?: string[];
  inStore?: boolean;
  requiredChampion?: string;
  requiredAlly?: string;
}

/** Finished items buyable on Summoner's Rift (map 11), split into legendaries and boots. */
export function parseItems(raw: { data: Record<string, RawItem> }): { items: Item[]; boots: Item[] } {
  const items: Item[] = [];
  const boots: Item[] = [];
  const seenNames = new Set<string>();
  const entries = Object.entries(raw.data).sort((a, b) => Number(a[0]) - Number(b[0]));
  for (const [id, it] of entries) {
    const tags = it.tags ?? [];
    const finished = !it.into || it.into.length === 0;
    const onRift = it.maps?.["11"] === true;
    const buyable = it.gold?.purchasable === true && it.inStore !== false;
    // Six-digit ids are mode-specific copies of regular items.
    if (id.length > 4 || !finished || !onRift || !buyable || it.requiredChampion || it.requiredAlly) continue;
    if (tags.includes("Consumable") || tags.includes("Trinket")) continue;
    const item: Item = { id: Number(id), name: it.name, gold: it.gold?.total ?? 0, tags };
    if (tags.includes("Boots")) boots.push(item);
    else if (item.gold >= 2000 && !seenNames.has(item.name)) {
      seenNames.add(item.name);
      items.push(item);
    }
  }
  return { items, boots };
}

interface RawSummoner {
  id: string;
  key: string;
  name: string;
  modes: string[];
}

export function parseSummoners(raw: { data: Record<string, RawSummoner> }): SummonerSpell[] {
  return Object.values(raw.data)
    .filter((s) => s.modes.includes("CLASSIC") && !s.id.includes("_"))
    .map((s) => ({ key: Number(s.key), id: s.id, name: s.name }))
    .sort((a, b) => a.key - b.key);
}

interface RawRuneStyle {
  id: number;
  key: string;
  name: string;
  icon: string;
  slots: { runes: { id: number; key: string; name: string; icon: string }[] }[];
}

export function parseRunes(raw: RawRuneStyle[]): RuneStyle[] {
  return raw.map((s) => ({
    id: s.id,
    key: s.key,
    name: s.name,
    icon: s.icon,
    slots: s.slots.map((slot) => slot.runes.map(({ id, key, name, icon }) => ({ id, key, name, icon }))),
  }));
}

// Stat shards are not in Data Dragon. Rows as listed by the client (offense, flex, defense).
const shard = (id: number, name: string, file: string): StatShard => ({
  id,
  name,
  icon: cdragonAsset(`/lol-game-data/assets/v1/perk-images/StatMods/${file}.png`),
});
export const STAT_SHARDS: StatShard[][] = [
  [
    shard(5008, "Force adaptative", "StatModsAdaptiveForceIcon"),
    shard(5005, "Vitesse d'attaque", "StatModsAttackSpeedIcon"),
    shard(5007, "Accélération de compétence", "StatModsCDRScalingIcon"),
  ],
  [
    shard(5008, "Force adaptative", "StatModsAdaptiveForceIcon"),
    shard(5010, "Vitesse de déplacement", "StatModsMovementSpeedIcon"),
    shard(5001, "PV croissants", "StatModsHealthPlusIcon"),
  ],
  [
    shard(5011, "PV", "StatModsHealthScalingIcon"),
    shard(5013, "Ténacité et résistance aux ralentissements", "StatModsTenacityIcon"),
    shard(5001, "PV croissants", "StatModsHealthPlusIcon"),
  ],
];

interface RawChampionDetail extends RawChampion {
  lore: string;
  partype: string;
  allytips: string[];
  passive: { name: string; description: string; image: { full: string } };
  spells: { id: string; name: string; description: string; cooldownBurn: string; image: { full: string } }[];
}

export function parseChampionDetail(raw: { data: Record<string, RawChampionDetail> }): ChampionDetail {
  const c = Object.values(raw.data)[0];
  return {
    id: c.id,
    key: Number(c.key),
    name: c.name,
    title: c.title,
    lore: c.lore,
    tags: c.tags as ChampionTag[],
    info: c.info,
    partype: c.partype,
    passive: { name: c.passive.name, description: c.passive.description, image: c.passive.image.full },
    spells: c.spells.map((s) => ({
      id: s.id,
      name: s.name,
      description: s.description,
      cooldown: s.cooldownBurn,
      image: s.image.full,
    })),
    allytips: c.allytips ?? [],
  };
}
