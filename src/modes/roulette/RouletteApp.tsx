"use client";
/* eslint-disable @next/next/no-img-element -- Data Dragon CDN images */

import { useMemo, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { ChampionDetailDialog } from "@/components/ChampionDetailDialog";
import { LaneIcon } from "@/components/LaneIcon";
import { Button, Segmented } from "@/components/ui";
import { championLoading } from "@/lib/assets";
import { LANE_LABELS, TAG_LABELS } from "@/lib/lanes";
import { storageKey } from "@/lib/persist";
import { CHAMPION_TAGS, type Champion, type ChampionTag, type GameData } from "@/lib/types";
import { decodeRoulette, encodeRoulette, respinPlayer, spin, type RouletteMode, type RouletteOptions, type RouletteResult } from "./logic";

interface RouletteState {
  players: string[];
  options: RouletteOptions;
  setPlayers: (p: string[]) => void;
  setOptions: (o: RouletteOptions) => void;
}

const useRoulette = create<RouletteState>()(
  persist(
    (set) => ({
      players: ["Joueur 1", "Joueur 2"],
      options: { mode: "full", theme: null },
      setPlayers: (players) => set({ players }),
      setOptions: (options) => set({ options }),
    }),
    { name: storageKey("roulette"), version: 1 },
  ),
);

function syncUrl(result: RouletteResult) {
  const url = new URL(window.location.href);
  url.search = encodeRoulette(result);
  window.history.replaceState(null, "", url);
}

type ThemeValue = ChampionTag | "random" | "none";

export function RouletteApp({ data }: { data: GameData }) {
  const { players, setPlayers, options, setOptions } = useRoulette();
  const [result, setResult] = useState<RouletteResult | null>(() => decodeRoulette(window.location.search, data.champions));
  const [copied, setCopied] = useState(false);
  const [detail, setDetail] = useState<Champion | null>(null);
  const byKey = useMemo(() => new Map(data.champions.map((c) => [c.key, c])), [data.champions]);

  const apply = (next: RouletteResult) => {
    setResult(next);
    setCopied(false);
    syncUrl(next);
  };
  const names = players.map((p, i) => p.trim() || `Joueur ${i + 1}`);

  return (
    <div className="space-y-6">
      <section aria-label="Joueurs et options" className="panel grid gap-6 p-5 md:grid-cols-[1fr_1fr]">
        <fieldset>
          <legend className="mb-2 text-sm text-mute">Joueurs ({players.length}/5)</legend>
          <ul className="space-y-2">
            {players.map((p, i) => (
              <li key={i} className="flex gap-2">
                <input
                  value={p}
                  maxLength={24}
                  aria-label={`Nom du joueur ${i + 1}`}
                  onChange={(e) => setPlayers(players.map((x, j) => (j === i ? e.target.value : x)))}
                  className="min-h-11 min-w-0 flex-1 rounded-sm border border-line bg-night px-3 text-base text-ink focus:border-gold"
                />
                <Button size="md" variant="subtle" aria-label={`Retirer ${names[i]}`} disabled={players.length <= 1} onClick={() => setPlayers(players.filter((_, j) => j !== i))}>
                  ×
                </Button>
              </li>
            ))}
          </ul>
          <Button size="sm" className="mt-2" disabled={players.length >= 5} onClick={() => setPlayers([...players, `Joueur ${players.length + 1}`])}>
            + Ajouter un joueur
          </Button>
        </fieldset>
        <div className="space-y-4">
          <div className="space-y-2">
            <span className="block text-sm text-mute">Que tirer ?</span>
            <Segmented<RouletteMode>
              label="Que tirer"
              value={options.mode}
              onChange={(mode) => setOptions({ ...options, mode })}
              options={[
                { value: "full", label: "Rôle + champion" },
                { value: "champions", label: "Champion" },
                { value: "lanes", label: "Rôle" },
              ]}
            />
          </div>
          {options.mode !== "lanes" && (
            <label className="block">
              <span className="text-sm text-mute">Compo à thème</span>
              <select
                value={options.theme ?? "none"}
                onChange={(e) => {
                  const v = e.target.value as ThemeValue;
                  setOptions({ ...options, theme: v === "none" ? null : v });
                }}
                className="mt-1 block min-h-11 w-full rounded-sm border border-line bg-night px-3 text-ink"
              >
                <option value="none">Aucun thème</option>
                <option value="random">Une classe au hasard</option>
                {CHAMPION_TAGS.map((t) => (
                  <option key={t} value={t}>
                    Que des {TAG_LABELS[t].toLowerCase()}s
                  </option>
                ))}
              </select>
            </label>
          )}
          <Button variant="primary" size="lg" className="w-full" onClick={() => apply(spin(names, data.champions, options, Math.random))}>
            Lancer la roulette
          </Button>
        </div>
      </section>

      {result && (
        <section aria-label="Résultat" className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-2xl font-bold">{result.theme ? `Compo ${TAG_LABELS[result.theme].toLowerCase()}s` : "Votre compo"}</h2>
            <Button
              size="sm"
              className="ml-auto"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(window.location.href);
                  setCopied(true);
                } catch {
                  setCopied(false);
                }
              }}
            >
              {copied ? "Lien copié" : "Copier le lien pour la team"}
            </Button>
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {result.assignments.map((a, i) => {
              const c = a.championKey !== null ? byKey.get(a.championKey) : undefined;
              return (
                <li key={`${a.player}-${i}`} className="animate-reveal gold-frame flex flex-col overflow-hidden bg-panel" style={{ animationDelay: `${i * 90}ms` }}>
                  {c ? (
                    <button type="button" onClick={() => setDetail(c)} className="relative aspect-[308/560] overflow-hidden bg-night" aria-label={`Voir la fiche de ${c.name}`}>
                      <img src={championLoading(c.id)} alt="" className="absolute inset-0 h-full w-full object-cover" />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-panel to-transparent px-3 pt-10 pb-2">
                        <span className="font-display text-lg font-bold text-gold-hi">{c.name}</span>
                      </div>
                    </button>
                  ) : (
                    <div className="flex aspect-[308/560] items-center justify-center bg-night">{a.lane && <LaneIcon lane={a.lane} size={72} className="text-gold" />}</div>
                  )}
                  <div className="space-y-2 p-3">
                    <p className="truncate font-semibold text-ink">{a.player}</p>
                    {a.lane && (
                      <p className="flex items-center gap-1.5 text-sm text-gold">
                        <LaneIcon lane={a.lane} size={16} /> {LANE_LABELS[a.lane]}
                      </p>
                    )}
                    {c && (
                      <Button size="sm" variant="subtle" className="w-full" onClick={() => apply(respinPlayer(result, i, data.champions, Math.random))}>
                        ↻ Autre champion
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      <ChampionDetailDialog champion={detail} version={data.version} open={!!detail} onClose={() => setDetail(null)} />
    </div>
  );
}
