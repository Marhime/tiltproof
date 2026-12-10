// Image URLs. Everything comes from Riot's Data Dragon CDN except the stat shard
// icons, which Data Dragon does not ship (CommunityDragon has them).
export const DDRAGON = "https://ddragon.leagueoflegends.com";
const CDRAGON_GAME_DATA = "https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default";

export const championSquare = (version: string, id: string) => `${DDRAGON}/cdn/${version}/img/champion/${id}.png`;
export const championSplash = (id: string, skin = 0) => `${DDRAGON}/cdn/img/champion/splash/${id}_${skin}.jpg`;
export const championLoading = (id: string, skin = 0) => `${DDRAGON}/cdn/img/champion/loading/${id}_${skin}.jpg`;
export const itemIcon = (version: string, id: number) => `${DDRAGON}/cdn/${version}/img/item/${id}.png`;
export const spellIcon = (version: string, file: string) => `${DDRAGON}/cdn/${version}/img/spell/${file}`;
export const summonerIcon = (version: string, id: string) => spellIcon(version, `${id}.png`);
export const passiveIcon = (version: string, file: string) => `${DDRAGON}/cdn/${version}/img/passive/${file}`;
export const runeIcon = (icon: string) => `${DDRAGON}/cdn/img/${icon}`;

/** Maps a "/lol-game-data/assets/..." client path to its CommunityDragon URL. */
export const cdragonAsset = (path: string) =>
  CDRAGON_GAME_DATA + path.replace("/lol-game-data/assets", "").toLowerCase();
