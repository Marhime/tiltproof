// The challenge deck. Each challenge is checkable at the end of a game.
// `group`: at most one challenge per group is drawn together (they would clash).
export type ChallengeCategory = "build" | "jeu" | "fun" | "hardcore";

export interface Challenge {
  id: string;
  text: string;
  category: ChallengeCategory;
  /** 1 = easy, 3 = hard. */
  difficulty: 1 | 2 | 3;
  group?: string;
}

export const CATEGORY_LABELS: Record<ChallengeCategory, string> = {
  build: "Build",
  jeu: "Jeu",
  fun: "Fun",
  hardcore: "Hardcore",
};

export const CHALLENGES: Challenge[] = [
  // Build
  { id: "no-boots", text: "Ne prends aucune paire de bottes de la partie", category: "build", difficulty: 2, group: "boots" },
  { id: "boots-last", text: "Achète tes bottes en tout dernier", category: "build", difficulty: 1, group: "boots" },
  { id: "only-ap", text: "N'achète que des objets de puissance (AP)", category: "build", difficulty: 2, group: "itemtype" },
  { id: "only-ad", text: "N'achète que des objets de dégâts d'attaque (AD)", category: "build", difficulty: 2, group: "itemtype" },
  { id: "full-tank", text: "Build full tank : uniquement PV, armure et résistance magique", category: "build", difficulty: 2, group: "itemtype" },
  { id: "under-3000", text: "Aucun objet à plus de 3 000 PO", category: "build", difficulty: 1, group: "price" },
  { id: "most-expensive", text: "À chaque retour en base, achète le composant le plus cher que tu peux payer", category: "build", difficulty: 1, group: "price" },
  { id: "copy-opponent", text: "Copie le build de ton adversaire direct", category: "build", difficulty: 2, group: "itemtype" },
  { id: "no-control-ward", text: "N'achète aucune balise de contrôle", category: "build", difficulty: 1, group: "wards" },
  { id: "new-item", text: "Termine un objet que tu n'as jamais acheté de ta vie", category: "build", difficulty: 1 },
  { id: "no-sell", text: "Ne vends rien et n'annule aucun achat", category: "build", difficulty: 1 },
  { id: "alphabetical", text: "Achète tes objets légendaires par ordre alphabétique", category: "build", difficulty: 2 },

  // Gameplay
  { id: "no-flash", text: "Ne prends pas Saut éclair", category: "jeu", difficulty: 2, group: "summoners" },
  { id: "ghost-ignite", text: "Joue avec Fantôme et Embrasement", category: "jeu", difficulty: 1, group: "summoners" },
  { id: "random-summoners", text: "Laisse un ami choisir tes sorts d'invocateur", category: "jeu", difficulty: 1, group: "summoners" },
  { id: "more-assists", text: "Finis avec plus d'assistances que de kills", category: "jeu", difficulty: 1, group: "kda" },
  { id: "first-blood", text: "Participe au premier sang (kill ou assistance)", category: "jeu", difficulty: 2 },
  { id: "under-5-deaths", text: "Meurs moins de 5 fois", category: "jeu", difficulty: 1, group: "deaths" },
  { id: "no-death-15", text: "Ne meurs pas avant la 15e minute", category: "jeu", difficulty: 2, group: "deaths" },
  { id: "wards-15", text: "Pose au moins 15 balises", category: "jeu", difficulty: 1, group: "wards" },
  { id: "first-dragon", text: "Participe au premier dragon", category: "jeu", difficulty: 2 },
  { id: "tower-dive", text: "Fais un kill sous une tour ennemie", category: "jeu", difficulty: 2 },
  { id: "kill-share", text: "Termine avec au moins 60 % de participation aux kills", category: "jeu", difficulty: 2, group: "kda" },
  { id: "no-recall-8", text: "Ne rentre pas à la base avant la 8e minute", category: "jeu", difficulty: 2 },
  { id: "steal-buff", text: "Vole un buff (rouge ou bleu) dans la jungle adverse", category: "jeu", difficulty: 2 },
  { id: "first-tower", text: "Participe à la destruction de la première tour", category: "jeu", difficulty: 2 },

  // Fun
  { id: "emote-kills", text: "Fais une émote après chacun de tes kills", category: "fun", difficulty: 1 },
  { id: "random-runes", text: "Laisse le hasard choisir ta page de runes", category: "fun", difficulty: 1 },
  { id: "ult-11", text: "Ne monte pas ton ultime avant le niveau 11", category: "fun", difficulty: 3 },
  { id: "max-e", text: "Monte ton E en premier, quoi qu'il arrive", category: "fun", difficulty: 1 },
  { id: "no-ping", text: "Zéro ping de toute la partie", category: "fun", difficulty: 1 },
  { id: "chat-off", text: "Coupe le chat et joue en silence", category: "fun", difficulty: 1 },
  { id: "dance-base", text: "Danse 10 secondes à la fontaine à chaque retour", category: "fun", difficulty: 1 },
  { id: "compliment", text: "Félicite un adversaire pour une belle action", category: "fun", difficulty: 1 },

  // Hardcore
  { id: "no-death", text: "Termine la partie sans mourir", category: "hardcore", difficulty: 3, group: "deaths" },
  { id: "five-kills-no-death", text: "Au moins 5 kills et aucune mort", category: "hardcore", difficulty: 3, group: "deaths" },
  { id: "solo-kill", text: "Réussis un solo kill sur ton adversaire direct", category: "hardcore", difficulty: 2 },
  { id: "no-recall-15", text: "Ne rentre pas à la base avant la 15e minute", category: "hardcore", difficulty: 3 },
  { id: "full-build", text: "Six objets complets avant la fin de partie", category: "hardcore", difficulty: 3 },
  { id: "no-flash-no-heal", text: "Ni Saut éclair ni Soins ni Barrière", category: "hardcore", difficulty: 3, group: "summoners" },
];
