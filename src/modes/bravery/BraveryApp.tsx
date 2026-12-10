"use client";
/* eslint-disable @next/next/no-img-element -- Data Dragon CDN images */

import { useMemo, useState, type ReactNode } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { ChampionDetailDialog } from "@/components/ChampionDetailDialog";
import { GameImage } from "@/components/ChampionIcon";
import { LaneIcon } from "@/components/LaneIcon";
import { Button, Segmented, Toggle } from "@/components/ui";
import { championSplash, itemIcon, runeIcon, summonerIcon } from "@/lib/assets";
import { LANE_LABELS } from "@/lib/lanes";
import { storageKey } from "@/lib/persist";
import { LANES, type BraveryData, type Lane, type Rune } from "@/lib/types";
import {
  decodeBravery,
  DEFAULT_OPTIONS,
  encodeBravery,
  rerollPart,
  rollBravery,
  type BraveryOptions,
  type BraveryPart,
  type BraveryResult,
} from "./logic";

interface BraveryState {
  options: BraveryOptions;
  wins: number;
  losses: number;
  setOptions: (o: BraveryOptions) => void;
  record: (result: "win" | "loss") => void;
}

const useBravery = create<BraveryState>()(
  persist(
    (set) => ({
      options: DEFAULT_OPTIONS,
      wins: 0,
      losses: 0,
      setOptions: (options) => set({ options }),
      record: (r) => set((s) => (r === "win" ? { wins: s.wins + 1 } : { losses: s.losses + 1 })),
    }),
    { name: storageKey("bravery"), version: 1 },
  ),
);

function syncUrl(result: BraveryResult | null) {
  const url = new URL(window.location.href);
  url.search = result ? encodeBravery(result) : "";
  window.history.replaceState(null, "", url);
}

export function BraveryApp({ data }: { data: BraveryData }) {
  const { options, setOptions, wins, losses, record } = useBravery();
  const [result, setResult] = useState<BraveryResult | null>(() => decodeBravery(window.location.search, data));
  const [shared] = useState(() => result !== null);
  const [recorded, setRecorded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);

  const apply = (next: BraveryResult) => {
    setResult(next);
    setRecorded(false);
    setCopied(false);
    syncUrl(next);
  };
  const reroll = (part: BraveryPart) => result && apply(rerollPart(result, part, data, options, Math.random));

  const lookup = useMemo(() => {
    const runes = new Map<number, Rune>();
    for (const s of data.styles) for (const slot of s.slots) for (const r of slot) runes.set(r.id, r);
    return {
      champion: new Map(data.champions.map((c) => [c.key, c])),
      item: new Map([...data.items, ...data.boots].map((i) => [i.id, i])),
      summoner: new Map(data.summoners.map((s) => [s.id, s])),
      style: new Map(data.styles.map((s) => [s.id, s])),
      rune: runes,
      shard: new Map(data.shards.flat().map((s) => [s.id, s])),
    };
  }, [data]);

  const champion = result ? lookup.champion.get(result.championKey) : undefined;

  return (
    <div className="space-y-6">
      <section aria-label="Options" className="panel flex flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
        <Segmented<Lane | "ANY">
          label="Rôle"
          value={options.lane}
          onChange={(lane) => setOptions({ ...options, lane })}
          options={[{ value: "ANY", label: "Rôle au hasard" }, ...LANES.map((l) => ({ value: l, label: LANE_LABELS[l] }))]}
        />
        <Toggle label="Build cohérent" hint="AP pour les mages, AD sinon" checked={options.coherentBuild} onChange={(coherentBuild) => setOptions({ ...options, coherentBuild })} />
        <Toggle label="Toujours Saut éclair" checked={options.alwaysFlash} onChange={(alwaysFlash) => setOptions({ ...options, alwaysFlash })} />
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <Button variant="primary" size="lg" onClick={() => apply(rollBravery(data, options, Math.random))}>
          {result ? "Nouveau tirage" : "Tirer mon build"}
        </Button>
        {result && (
          <Button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(window.location.href);
                setCopied(true);
              } catch {
                setCopied(false);
              }
            }}
          >
            {copied ? "Lien copié" : "Copier le lien"}
          </Button>
        )}
        <span className="ml-auto text-sm text-mute tabular-nums">
          Tes parties Bravery : <span className="text-win">{wins} V</span> · <span className="text-loss">{losses} D</span>
        </span>
      </div>
      {shared && result && <p className="text-sm text-gold">Build partagé par un ami. Lance un nouveau tirage quand tu veux le tien.</p>}

      {result && champion ? (
        <article className="gold-frame grid overflow-hidden bg-panel lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="relative min-h-80 bg-night">
            <img key={champion.key} src={championSplash(champion.id)} alt="" className="animate-reveal absolute inset-0 h-full w-full object-cover object-top" />
            <div className="absolute inset-0 bg-gradient-to-t from-panel via-panel/30 to-transparent" />
            <div className="absolute right-4 bottom-4 left-4 space-y-3">
              <p className="eyebrow flex items-center gap-1.5">
                <LaneIcon lane={result.lane} size={16} /> {LANE_LABELS[result.lane]}
              </p>
              <h2 className="text-4xl font-bold">{champion.name}</h2>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={() => setDetailOpen(true)}>
                  Fiche
                </Button>
                <Button size="sm" onClick={() => reroll("champion")}>
                  Autre champion
                </Button>
              </div>
            </div>
          </div>

          <div className="divide-y divide-line">
            <Part title="Sorts d'invocateur" onReroll={() => reroll("summoners")}>
              <div className="flex gap-3">
                {result.summoners.map((id) => {
                  const s = lookup.summoner.get(id);
                  return s ? (
                    <div key={id} className="flex items-center gap-2">
                      <GameImage src={summonerIcon(data.version, s.id)} alt={s.name} size={40} className="border border-line" />
                      <span className="text-sm">{s.name}</span>
                    </div>
                  ) : null;
                })}
              </div>
            </Part>

            <Part title="Build, dans l'ordre" onReroll={() => reroll("items")}>
              <ol className="grid grid-cols-3 gap-3 sm:grid-cols-6">
                {result.items.map((id, i) => {
                  const item = lookup.item.get(id);
                  return item ? (
                    <li key={id} className="text-center">
                      <div className="relative mx-auto w-fit">
                        <GameImage src={itemIcon(data.version, id)} alt={item.name} size={52} className="border border-gold-lo/60" />
                        <span className="absolute -top-2 -left-2 rounded-full bg-abyss px-1.5 text-xs font-bold text-gold">{i + 1}</span>
                      </div>
                      <span className="mt-1 block text-[11px] leading-tight text-mute">{item.name}</span>
                    </li>
                  ) : null;
                })}
              </ol>
            </Part>

            <Part title="Runes" onReroll={() => reroll("runes")}>
              <div className="grid gap-4 sm:grid-cols-2">
                <RuneTree
                  styleName={lookup.style.get(result.runes.primaryStyle)?.name}
                  styleIcon={lookup.style.get(result.runes.primaryStyle)?.icon}
                  runes={result.runes.primary.map((id) => lookup.rune.get(id))}
                  keystone
                />
                <div className="space-y-4">
                  <RuneTree
                    styleName={lookup.style.get(result.runes.secondaryStyle)?.name}
                    styleIcon={lookup.style.get(result.runes.secondaryStyle)?.icon}
                    runes={result.runes.secondary.map((id) => lookup.rune.get(id))}
                  />
                  <div className="flex gap-2">
                    {result.runes.shards.map((id, i) => {
                      const s = lookup.shard.get(id);
                      return s ? <GameImage key={i} src={s.icon} alt={s.name} size={26} className="rounded-full border border-line p-0.5" /> : null;
                    })}
                  </div>
                </div>
              </div>
            </Part>

            <Part title="Compétence à monter en premier" onReroll={() => reroll("skill")}>
              <span className="font-display text-4xl font-bold text-gold-hi">{result.maxFirst}</span>
            </Part>

            <div className="flex flex-wrap items-center gap-2 px-5 py-4">
              <span className="mr-auto text-sm text-mute">{recorded ? "Partie enregistrée. Bien joué (ou pas)." : "Partie terminée ?"}</span>
              <Button
                variant="win"
                disabled={recorded}
                onClick={() => {
                  record("win");
                  setRecorded(true);
                }}
              >
                Victoire
              </Button>
              <Button
                variant="loss"
                disabled={recorded}
                onClick={() => {
                  record("loss");
                  setRecorded(true);
                }}
              >
                Défaite
              </Button>
            </div>
          </div>
        </article>
      ) : (
        <div className="panel flex min-h-64 items-center justify-center px-6 text-center text-mute">
          Choisis tes options, puis tire ton build. Chaque partie peut être retirée séparément.
        </div>
      )}

      <ChampionDetailDialog champion={champion ?? null} version={data.version} open={detailOpen} onClose={() => setDetailOpen(false)} />
    </div>
  );
}

function Part({ title, onReroll, children }: { title: string; onReroll: () => void; children: ReactNode }) {
  return (
    <section className="px-5 py-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="font-sans text-sm font-semibold text-gold">{title}</h3>
        <Button size="sm" variant="subtle" onClick={onReroll} aria-label={`Retirer : ${title}`}>
          ↻ Retirer
        </Button>
      </div>
      {children}
    </section>
  );
}

function RuneTree({ styleName, styleIcon, runes, keystone }: { styleName?: string; styleIcon?: string; runes: (Rune | undefined)[]; keystone?: boolean }) {
  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        {styleIcon && <GameImage src={runeIcon(styleIcon)} alt="" size={22} />}
        <span className="text-sm font-semibold text-ink">{styleName}</span>
      </div>
      <ul className="space-y-1.5">
        {runes.map((r, i) =>
          r ? (
            <li key={r.id} className="flex items-center gap-2 text-sm">
              <GameImage src={runeIcon(r.icon)} alt="" size={keystone && i === 0 ? 40 : 28} className="rounded-full" />
              <span className={keystone && i === 0 ? "font-semibold text-gold-hi" : "text-mute"}>{r.name}</span>
            </li>
          ) : null,
        )}
      </ul>
    </div>
  );
}
