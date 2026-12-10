"use client";

import { useMemo, useState } from "react";
import { ChampionIcon } from "@/components/ChampionIcon";
import { Button } from "@/components/ui";
import type { Champion } from "@/lib/types";
import type { KillEntry } from "./logic";

const normalize = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const MAX_ENEMIES = 5;

/** Enemy champions you killed this game, with how many times. */
export function KillPicker({
  champions,
  version,
  kills,
  owned,
  onChange,
}: {
  champions: Champion[];
  version: string;
  kills: KillEntry[];
  /** Champions already alive in the run: they cannot be captured again. */
  owned: Set<number>;
  onChange: (kills: KillEntry[]) => void;
}) {
  const [query, setQuery] = useState("");
  const byKey = useMemo(() => new Map(champions.map((c) => [c.key, c])), [champions]);
  const matches = useMemo(() => {
    const q = normalize(query.trim());
    if (!q) return [];
    return champions.filter((c) => normalize(c.name).includes(q) && !kills.some((k) => k.championKey === c.key)).slice(0, 6);
  }, [champions, query, kills]);

  const setCount = (key: number, count: number) => onChange(kills.map((k) => (k.championKey === key ? { ...k, kills: count } : k)));

  return (
    <div className="space-y-3">
      {kills.length < MAX_ENEMIES && (
        <div>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ajouter un champion adverse tué"
            aria-label="Chercher un champion adverse"
            className="min-h-11 w-full rounded-sm border border-line bg-night px-3 text-base text-ink placeholder:text-faint focus:border-gold"
          />
          {matches.length > 0 && (
            <ul className="mt-1 flex flex-wrap gap-1" aria-label="Résultats">
              {matches.map((c) => (
                <li key={c.key}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange([...kills, { championKey: c.key, kills: 1 }]);
                      setQuery("");
                    }}
                    className="flex min-h-10 items-center gap-2 rounded-sm border border-line bg-panel px-2 text-sm hover:border-gold"
                  >
                    <ChampionIcon champion={c} version={version} size={28} />
                    {c.name}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {kills.length === 0 ? (
        <p className="text-sm text-mute">Aucun kill noté. Sans kill, pas de capture.</p>
      ) : (
        <ul className="space-y-2">
          {kills.map((k) => {
            const c = byKey.get(k.championKey);
            if (!c) return null;
            return (
              <li key={k.championKey} className="flex items-center gap-3 border border-line bg-night px-2 py-1.5">
                <ChampionIcon champion={c} version={version} size={36} dimmed={owned.has(c.key)} />
                <span className="min-w-0 flex-1 text-sm">
                  <span className="block truncate text-ink">{c.name}</span>
                  {owned.has(c.key) && <span className="text-xs text-mute">Déjà dans ta run, ne peut pas sortir</span>}
                </span>
                <Button size="sm" aria-label={`Un kill de moins sur ${c.name}`} disabled={k.kills <= 1} onClick={() => setCount(c.key, k.kills - 1)}>
                  −
                </Button>
                <output className="w-14 text-center text-sm tabular-nums text-gold-hi" aria-label={`Kills sur ${c.name}`}>
                  {k.kills} kill{k.kills > 1 ? "s" : ""}
                </output>
                <Button size="sm" aria-label={`Un kill de plus sur ${c.name}`} disabled={k.kills >= 20} onClick={() => setCount(c.key, k.kills + 1)}>
                  +
                </Button>
                <Button size="sm" variant="subtle" aria-label={`Retirer ${c.name}`} onClick={() => onChange(kills.filter((x) => x.championKey !== c.key))}>
                  ×
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
