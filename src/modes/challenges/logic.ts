// Random challenges: draw a few for the next game, or fill a bingo card to
// complete over several games.
import { shuffle, type Rng } from "@/lib/random";
import { CHALLENGES, type Challenge, type ChallengeCategory } from "./data";

export interface ChallengeFilter {
  categories: ChallengeCategory[];
  maxDifficulty: 1 | 2 | 3;
}

export const DEFAULT_FILTER: ChallengeFilter = { categories: ["build", "jeu", "fun", "hardcore"], maxDifficulty: 3 };

export function filterDeck(filter: ChallengeFilter, deck: Challenge[] = CHALLENGES): Challenge[] {
  return deck.filter((c) => filter.categories.includes(c.category) && c.difficulty <= filter.maxDifficulty);
}

/** Up to `count` challenges, never two from the same group. */
export function drawChallenges(count: number, filter: ChallengeFilter, rng: Rng, deck: Challenge[] = CHALLENGES): Challenge[] {
  const picked: Challenge[] = [];
  const groups = new Set<string>();
  for (const c of shuffle(filterDeck(filter, deck), rng)) {
    if (picked.length >= count) break;
    if (c.group && groups.has(c.group)) continue;
    if (c.group) groups.add(c.group);
    picked.push(c);
  }
  return picked;
}

export interface BingoCell {
  challengeId: string;
  doneAt: number | null;
}

export interface BingoCard {
  id: string;
  size: 3 | 4 | 5;
  createdAt: number;
  cells: BingoCell[];
}

/** A card can repeat groups (each cell is its own game), but never the same challenge twice. */
export function createCard(input: { id: string; size: 3 | 4 | 5; filter: ChallengeFilter; now: number; rng: Rng }): BingoCard | null {
  const deck = filterDeck(input.filter);
  const needed = input.size * input.size;
  if (deck.length < needed) return null;
  const cells = shuffle(deck, input.rng)
    .slice(0, needed)
    .map((c) => ({ challengeId: c.id, doneAt: null }));
  return { id: input.id, size: input.size, createdAt: input.now, cells };
}

export function toggleCell(card: BingoCard, index: number, now: number): BingoCard {
  const cells = card.cells.map((cell, i) => (i === index ? { ...cell, doneAt: cell.doneAt ? null : now } : cell));
  return { ...card, cells };
}

/** Every completed row, column and diagonal, as lists of cell indexes. */
export function completedLines(card: BingoCard): number[][] {
  const n = card.size;
  const lines: number[][] = [];
  for (let r = 0; r < n; r++) lines.push(Array.from({ length: n }, (_, c) => r * n + c));
  for (let c = 0; c < n; c++) lines.push(Array.from({ length: n }, (_, r) => r * n + c));
  lines.push(Array.from({ length: n }, (_, i) => i * n + i));
  lines.push(Array.from({ length: n }, (_, i) => i * n + (n - 1 - i)));
  return lines.filter((line) => line.every((i) => card.cells[i]?.doneAt));
}

export const challengeById = (id: string) => CHALLENGES.find((c) => c.id === id);
