"use client";

import { useMemo, useState } from "react";
import { ChampionIcon } from "@/components/ChampionIcon";
import { Segmented } from "@/components/ui";
import type { Champion } from "@/lib/types";
import { isDead, isExcluded, livesLeft, type NuzlockeRun } from "./logic";

type Filter = "all" | "alive" | "dead" | "excluded";

const normalize = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function ChampionPool({
  run,
  champions,
  version,
  onSelect,
}: {
  run: NuzlockeRun;
  champions: Champion[];
  version: string;
  onSelect: (champion: Champion) => void;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const maxLives = run.rules.lives;

  const visible = useMemo(() => {
    const q = normalize(query.trim());
    return champions.filter((c) => {
      if (q && !normalize(c.name).includes(q)) return false;
      const excluded = isExcluded(run, c.key);
      const dead = isDead(run, c.key);
      if (filter === "alive") return !excluded && !dead;
      if (filter === "dead") return !excluded && dead;
      if (filter === "excluded") return excluded;
      return true;
    });
  }, [champions, query, filter, run]);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Chercher un champion"
          aria-label="Chercher un champion"
          className="min-h-11 w-full rounded-sm border border-line bg-night px-3 text-base text-ink placeholder:text-faint focus:border-gold sm:w-64"
        />
        <Segmented
          label="Filtrer les champions"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "Tous" },
            { value: "alive", label: "En vie" },
            { value: "dead", label: "Morts" },
            { value: "excluded", label: "Exclus" },
          ]}
        />
        <span className="text-sm text-mute">{visible.length} champions</span>
      </div>
      <p className="mt-2 text-xs text-mute">Clique sur un champion pour voir sa fiche, l&apos;exclure de la run ou le ressusciter.</p>
      {visible.length === 0 ? (
        <p className="mt-6 text-sm text-mute">Aucun champion ne correspond.</p>
      ) : (
        <ul className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(64px,1fr))] gap-2">
          {visible.map((c) => {
            const excluded = isExcluded(run, c.key);
            const dead = !excluded && isDead(run, c.key);
            const lives = Math.max(0, livesLeft(run, c.key));
            const status = excluded ? "exclu" : dead ? "mort" : `${lives} vie${lives > 1 ? "s" : ""}`;
            return (
              <li key={c.key}>
                <button
                  type="button"
                  onClick={() => onSelect(c)}
                  aria-label={`${c.name}, ${status}`}
                  className={`group relative block w-full overflow-hidden border transition-colors ${
                    excluded ? "border-dashed border-faint" : dead ? "border-loss/40" : "border-line hover:border-gold"
                  }`}
                >
                  <ChampionIcon champion={c} version={version} size={64} dimmed={excluded || dead} className="h-auto! w-full! aspect-square" />
                  {dead && (
                    <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center text-3xl font-bold text-loss/90">
                      ✕
                    </span>
                  )}
                  {!excluded && !dead && maxLives > 1 && (
                    <span aria-hidden="true" className="absolute right-1 bottom-1 flex gap-0.5">
                      {Array.from({ length: lives }, (_, i) => (
                        <span key={i} className="h-1.5 w-1.5 rotate-45 bg-win shadow" />
                      ))}
                    </span>
                  )}
                  <span className="block truncate bg-night px-1 py-0.5 text-center text-[11px] text-mute group-hover:text-ink">{c.name}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
