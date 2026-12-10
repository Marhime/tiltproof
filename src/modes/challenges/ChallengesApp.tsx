"use client";

import { useMemo, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { Button, Segmented } from "@/components/ui";
import { storageKey } from "@/lib/persist";
import { newId } from "@/lib/random";
import { CATEGORY_LABELS, type Challenge, type ChallengeCategory } from "./data";
import { challengeById, completedLines, createCard, DEFAULT_FILTER, drawChallenges, toggleCell, type BingoCard, type ChallengeFilter } from "./logic";

interface DrawnChallenge {
  id: string;
  done: boolean;
}

interface ChallengesState {
  filter: ChallengeFilter;
  count: 1 | 2 | 3;
  drawn: DrawnChallenge[];
  tally: { done: number; tried: number };
  card: BingoCard | null;
  setFilter: (f: ChallengeFilter) => void;
  setCount: (c: 1 | 2 | 3) => void;
  setDrawn: (d: DrawnChallenge[]) => void;
  closeGame: () => void;
  setCard: (c: BingoCard | null) => void;
}

const useChallenges = create<ChallengesState>()(
  persist(
    (set) => ({
      filter: DEFAULT_FILTER,
      count: 2,
      drawn: [],
      tally: { done: 0, tried: 0 },
      card: null,
      setFilter: (filter) => set({ filter }),
      setCount: (count) => set({ count }),
      setDrawn: (drawn) => set({ drawn }),
      closeGame: () =>
        set((s) => ({
          tally: { done: s.tally.done + s.drawn.filter((d) => d.done).length, tried: s.tally.tried + s.drawn.length },
          drawn: [],
        })),
      setCard: (card) => set({ card }),
    }),
    { name: storageKey("challenges"), version: 1 },
  ),
);

const CATEGORY_TONE: Record<ChallengeCategory, string> = {
  build: "text-gold border-gold/50",
  jeu: "text-win border-win/50",
  fun: "text-[#c39bff] border-[#c39bff]/50",
  hardcore: "text-loss border-loss/50",
};

function Difficulty({ level }: { level: number }) {
  return (
    <span aria-label={`Difficulté ${level} sur 3`} className="inline-flex gap-0.5">
      {[1, 2, 3].map((i) => (
        <span key={i} className={`h-1.5 w-1.5 rotate-45 ${i <= level ? "bg-gold" : "bg-line"}`} />
      ))}
    </span>
  );
}

function Badge({ challenge }: { challenge: Challenge }) {
  return (
    <span className={`inline-flex items-center gap-2 rounded-sm border px-1.5 py-0.5 text-[11px] font-semibold ${CATEGORY_TONE[challenge.category]}`}>
      {CATEGORY_LABELS[challenge.category]}
      <Difficulty level={challenge.difficulty} />
    </span>
  );
}

export function ChallengesApp() {
  const state = useChallenges();
  const [view, setView] = useState<"draw" | "bingo">("draw");
  const { filter, setFilter } = state;

  const toggleCategory = (c: ChallengeCategory) => {
    const has = filter.categories.includes(c);
    if (has && filter.categories.length === 1) return;
    setFilter({ ...filter, categories: has ? filter.categories.filter((x) => x !== c) : [...filter.categories, c] });
  };

  return (
    <div className="space-y-6">
      <section aria-label="Filtres" className="panel flex flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-mute">Catégories</span>
          {(Object.keys(CATEGORY_LABELS) as ChallengeCategory[]).map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={filter.categories.includes(c)}
              onClick={() => toggleCategory(c)}
              className={`min-h-9 rounded-sm border px-3 text-sm ${filter.categories.includes(c) ? CATEGORY_TONE[c] + " bg-panel-hi" : "border-line text-faint"}`}
            >
              {CATEGORY_LABELS[c]}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-mute">Difficulté max</span>
          <Segmented<1 | 2 | 3>
            label="Difficulté maximale"
            value={filter.maxDifficulty}
            onChange={(maxDifficulty) => setFilter({ ...filter, maxDifficulty })}
            options={[
              { value: 1, label: "Facile" },
              { value: 2, label: "Moyen" },
              { value: 3, label: "Dur" },
            ]}
          />
        </div>
      </section>

      <Segmented
        label="Format"
        value={view}
        onChange={setView}
        options={[
          { value: "draw", label: "Défis de la partie" },
          { value: "bingo", label: "Carte bingo" },
        ]}
      />

      {view === "draw" ? <DrawView /> : <BingoView />}
    </div>
  );
}

function DrawView() {
  const { filter, count, setCount, drawn, setDrawn, closeGame, tally } = useChallenges();
  const [empty, setEmpty] = useState(false);
  const roll = () => {
    const picked = drawChallenges(count, filter, Math.random);
    setEmpty(picked.length === 0);
    setDrawn(picked.map((c) => ({ id: c.id, done: false })));
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Segmented<1 | 2 | 3>
          label="Nombre de défis"
          value={count}
          onChange={setCount}
          options={[
            { value: 1, label: "1 défi" },
            { value: 2, label: "2 défis" },
            { value: 3, label: "3 défis" },
          ]}
        />
        <Button variant="primary" size="lg" onClick={roll}>
          {drawn.length ? "Retirer" : "Tirer mes défis"}
        </Button>
        <span className="ml-auto text-sm text-mute tabular-nums">
          Défis réussis : {tally.done} / {tally.tried}
        </span>
      </div>
      {empty && <p className="text-sm text-loss">Aucun défi ne correspond à ces filtres.</p>}
      {drawn.length > 0 && (
        <>
          <ul className="grid gap-3 md:grid-cols-3">
            {drawn.map((d, i) => {
              const c = challengeById(d.id);
              if (!c) return null;
              return (
                <li key={d.id} className="animate-reveal" style={{ animationDelay: `${i * 80}ms` }}>
                  <button
                    type="button"
                    aria-pressed={d.done}
                    onClick={() => setDrawn(drawn.map((x) => (x.id === d.id ? { ...x, done: !x.done } : x)))}
                    className={`gold-frame flex h-full w-full flex-col gap-3 bg-panel p-5 text-left transition-colors ${d.done ? "border-win/70 bg-win/5" : "hover:bg-panel-hi"}`}
                  >
                    <Badge challenge={c} />
                    <span className="font-display text-lg leading-snug text-gold-hi">{c.text}</span>
                    <span className={`mt-auto text-sm ${d.done ? "text-win" : "text-mute"}`}>{d.done ? "✓ Réussi" : "Clique quand c'est réussi"}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <Button onClick={closeGame}>Partie terminée : enregistrer le score</Button>
        </>
      )}
    </section>
  );
}

function BingoView() {
  const { filter, card, setCard } = useChallenges();
  const [size, setSize] = useState<3 | 4 | 5>(card?.size ?? 3);
  const [error, setError] = useState(false);
  const lines = useMemo(() => (card ? completedLines(card) : []), [card]);
  const inLine = new Set(lines.flat());

  const newCard = () => {
    const next = createCard({ id: newId(), size, filter, now: Date.now(), rng: Math.random });
    setError(!next);
    if (next) setCard(next);
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Segmented<3 | 4 | 5>
          label="Taille de la carte"
          value={size}
          onChange={setSize}
          options={[
            { value: 3, label: "3 × 3" },
            { value: 4, label: "4 × 4" },
            { value: 5, label: "5 × 5" },
          ]}
        />
        <Button variant={card ? "ghost" : "primary"} size={card ? "md" : "lg"} onClick={newCard}>
          {card ? "Nouvelle carte" : "Créer ma carte"}
        </Button>
        {card && (
          <span className="ml-auto font-display text-lg text-gold-hi">
            {lines.length ? `${lines.length} bingo${lines.length > 1 ? "s" : ""} !` : `${card.cells.filter((c) => c.doneAt).length} / ${card.cells.length} cases`}
          </span>
        )}
      </div>
      {error && <p className="text-sm text-loss">Pas assez de défis pour cette taille avec ces filtres : élargis-les ou prends une carte plus petite.</p>}
      {card ? (
        <ol className="grid gap-2" style={{ gridTemplateColumns: `repeat(${card.size}, minmax(0, 1fr))` }}>
          {card.cells.map((cell, i) => {
            const c = challengeById(cell.challengeId);
            if (!c) return <li key={i} />;
            const done = !!cell.doneAt;
            return (
              <li key={cell.challengeId}>
                <button
                  type="button"
                  aria-pressed={done}
                  onClick={() => setCard(toggleCell(card, i, Date.now()))}
                  className={`flex aspect-square w-full flex-col justify-between gap-1 overflow-hidden border p-2 text-left text-[11px] leading-snug transition-colors sm:p-3 sm:text-sm ${
                    inLine.has(i) ? "border-gold bg-gold/15 text-gold-hi" : done ? "border-win/60 bg-win/10 text-ink" : "border-line bg-panel text-mute hover:border-gold-lo hover:text-ink"
                  }`}
                >
                  <span className="line-clamp-5">{c.text}</span>
                  <span className="flex items-center justify-between">
                    <Difficulty level={c.difficulty} />
                    {done && <span className="font-bold text-win">✓</span>}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      ) : (
        <div className="panel flex min-h-48 items-center justify-center px-6 text-center text-mute">
          Une carte de défis à compléter au fil de tes parties. Coche une case dès que tu réussis son défi, et vise la ligne complète.
        </div>
      )}
    </section>
  );
}
