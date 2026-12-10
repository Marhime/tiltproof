// Generates two things from the compact snapshots in scripts/data:
//  - fixtures/ddragon/**: offline copies of the Data Dragon files the app reads,
//    laid out like the real URLs (used by DDRAGON_OFFLINE=1 and the e2e tests)
//  - src/lib/lanes-data.ts: champion key -> lanes, from the LoL wiki snapshot
// Run: node scripts/build-fixtures.mjs
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => JSON.parse(readFileSync(join(root, p), "utf8"));
const write = (p, data) => {
  const file = join(root, p);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, typeof data === "string" ? data : JSON.stringify(data));
};

const { v: version, c: champs } = read("scripts/data/champions.compact.json");
const bravery = read("scripts/data/bravery.compact.json");
const ahri = read("scripts/data/ahri.detail.json");
const base = `fixtures/ddragon/cdn/${version}/data/fr_FR`;

write("fixtures/ddragon/api/versions.json", [version, "16.23.1"]);

// champion.json
const championData = {};
for (const [key, id, name, title, tags, info, partype] of champs) {
  const [attack, defense, magic, difficulty] = info.split(",").map(Number);
  championData[id] = {
    id, key, name, title, partype,
    tags: tags.split(","),
    info: { attack, defense, magic, difficulty },
    image: { full: `${id}.png` },
  };
}
write(`${base}/champion.json`, { type: "champion", format: "standAloneComplex", version, data: championData });
write(`${base}/champion/Ahri.json`, { type: "champion", version, data: { Ahri: ahri } });

// item.json: the real final items plus a few entries the parser must filter out
const sr = { 11: true, 12: true };
const itemData = {};
for (const [id, name, total, tags] of bravery.legend) {
  itemData[id] = { name, gold: { total, purchasable: true }, tags: tags.split(","), maps: sr, image: { full: `${id}.png` } };
}
for (const [id, name, total] of bravery.boots) {
  itemData[id] = { name, gold: { total, purchasable: true }, tags: ["Boots"], maps: sr, image: { full: `${id}.png` } };
}
Object.assign(itemData, {
  1036: { name: "Épée longue", into: ["3004"], gold: { total: 350, purchasable: true }, tags: ["Damage"], maps: sr, image: { full: "1036.png" } },
  2003: { name: "Potion de soins", gold: { total: 50, purchasable: true }, tags: ["Consumable"], maps: sr, image: { full: "2003.png" } },
  3006: { name: "Jambières du berserker", into: ["3170"], gold: { total: 1100, purchasable: true }, tags: ["Boots"], maps: sr, image: { full: "3006.png" } },
  323003: { name: "Bâton de l'archange", gold: { total: 2900, purchasable: true }, tags: ["SpellDamage"], maps: sr, image: { full: "323003.png" } },
  7001: { name: "Chef-d'œuvre d'Ornn", requiredAlly: "Ornn", gold: { total: 3300, purchasable: true }, tags: ["Damage"], maps: sr, image: { full: "7001.png" } },
  4403: { name: "Objet ARAM", gold: { total: 3000, purchasable: true }, tags: ["Damage"], maps: { 12: true }, image: { full: "4403.png" } },
});
write(`${base}/item.json`, { type: "item", version, data: itemData });

// summoner.json: SR spells plus a couple of other-mode ones
const summonerData = {};
for (const [key, id, name] of bravery.summoners) {
  summonerData[id] = { id, key, name, modes: ["CLASSIC", "ARAM"], image: { full: `${id}.png` } };
}
summonerData.SummonerSnowball = { id: "SummonerSnowball", key: "32", name: "Boule de neige", modes: ["ARAM"], image: { full: "SummonerSnowball.png" } };
summonerData.SummonerFlash_Jade = { id: "SummonerFlash_Jade", key: "74", name: "Saut éclair", modes: ["JADE"], image: { full: "SummonerFlash_Jade.png" } };
write(`${base}/summoner.json`, { type: "summoner", version, data: summonerData });

// runesReforged.json
write(`${base}/runesReforged.json`, bravery.runes.map(([id, key, name, icon, slots]) => ({
  id, key, name, icon,
  slots: slots.map((runes) => ({ runes: runes.map(([rid, rkey, rname, ricon]) => ({ id: rid, key: rkey, name: rname, icon: ricon, shortDesc: "", longDesc: "" })) })),
})));

// lanes-data.ts: wiki snapshot (English names) matched to champion keys
const snapshot = JSON.parse(readFileSync(join(root, "scripts/data/lanes_snapshot.json"), "utf8"));
const norm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z]/g, "");
const special = { nunuwillump: "20" };
const byNorm = new Map();
for (const [key, id, name] of champs) {
  byNorm.set(norm(id), key);
  byNorm.set(norm(name), key);
}
const lanes = {};
const unmatched = [];
for (const [name, codes] of snapshot) {
  const key = special[norm(name)] ?? byNorm.get(norm(name));
  if (!key) unmatched.push(name);
  else lanes[key] = codes;
}
const missing = champs.filter(([key]) => !lanes[key]).map(([, , name]) => name);
const body = Object.entries(lanes)
  .sort((a, b) => Number(a[0]) - Number(b[0]))
  .map(([k, v]) => `  ${k}: "${v}",`)
  .join("\n");
write(
  "src/lib/lanes-data.ts",
  `// Generated by scripts/build-fixtures.mjs from the LoL wiki "draft position" table.\n` +
    `// Champion key -> lanes (T = top, J = jungle, M = mid, B = bot, S = support).\n` +
    `export const LANES_BY_KEY: Record<number, string> = {\n${body}\n};\n`,
);
console.log(`fixtures for ${version}: ${champs.length} champions, ${Object.keys(itemData).length} items`);
console.log(`lanes: ${Object.keys(lanes).length} matched; unmatched wiki names: ${unmatched.join(", ") || "none"}; no lanes: ${missing.join(", ")}`);
