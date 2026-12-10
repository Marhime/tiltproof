# Tiltproof

Modes de jeu et défis aléatoires pour League of Legends : **Nuzlocke**, **Ultimate Bravery**, **Gauntlet**, **Défis aléatoires** (avec carte bingo) et **Roulette entre potes**.

### Le Nuzlocke

Façon Pokémon, d'après le concept NuzLoL de Splinter (règles de la V1) : un starter à choisir parmi trois, une seule vie par champion, des rounds de capture (chaque placement, puis tous les 100 LP ou toutes les N victoires) où une roue pondérée par tes kills désigne le champion capturé, une équipe de six et un PC, l'obéissance (trop de parties d'affilée avec le même champion), la négligence (un champion oublié sur le banc finit par partir) et les parties à vide en cas de ban. Toutes ces valeurs sont réglables.

Next.js 16 (App Router, Cache Components) · React 19 · TypeScript · Tailwind CSS 4 · Zustand · Vitest · Playwright.

## Démarrer

```bash
npm install
npm run dev          # http://localhost:3000, données Data Dragon en direct
```

Sans accès à Internet (ou pour les tests), l'app peut lire un instantané des données :

```bash
DDRAGON_OFFLINE=1 npm run dev
```

## Scripts

| Commande | Rôle |
| --- | --- |
| `npm run typecheck` / `npm run lint` | TypeScript et ESLint |
| `npm test` | Tests unitaires de la logique des modes (Vitest) |
| `npm run build:offline` | Build de production sur l'instantané `fixtures/` |
| `npm run test:e2e` | Parcours complets dans Chrome, desktop + mobile (Playwright, sur le build) |
| `npm run fixtures` | Régénère `fixtures/ddragon` et `src/lib/lanes-data.ts` depuis `scripts/data` |

## Architecture

```
src/
  app/                 pages (une par mode), rendues côté serveur pour le SEO
  components/          UI partagée : fiche champion, dialogues, icônes de rôle…
  lib/
    ddragon.ts         chargement Data Dragon côté serveur ("use cache", rafraîchi toutes les heures)
    ddragon-parse.ts   parsing pur des JSON Riot (testé)
    lanes-data.ts      rôles par champion, tirés du wiki LoL (généré)
    random.ts          RNG injectable (tests déterministes, liens partageables)
  modes/<mode>/
    logic.ts           règles du mode, fonctions pures
    *App.tsx           interface du mode (client)
fixtures/ddragon/      instantané Data Dragon 16.24.1 (tests, CI, hors ligne)
tests/unit, tests/e2e
```

- **Données** : Data Dragon (Riot) pour les champions, objets, runes et sorts, en français. Les pages sont pré-rendues et revalidées toutes les heures : un nouveau patch est pris en compte sans redéployer.
- **Rôles** : la table du wiki LoL est embarquée. Un champion absent du wiki (sortie récente) reçoit un rôle estimé d'après sa classe, signalé dans l'interface.
- **Sauvegarde** : tout est en `localStorage` (clés `tiltproof:*`), en JSON simple, prêt à être synchronisé avec des comptes.

## Feuille de route

1. ✅ Les 5 modes en local
2. Comptes et synchro des runs (Supabase Auth + Postgres)
3. Mise en ligne avec nom de domaine, puis publicités (politique de confidentialité, consentement, et respect de la politique fan de Riot)

## Mentions

Tiltproof was created under Riot Games' "Legal Jibber Jabber" policy using assets owned by Riot Games. Riot Games does not endorse or sponsor this project.

Images des fragments de stats : CommunityDragon.
