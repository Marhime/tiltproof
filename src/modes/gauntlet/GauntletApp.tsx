"use client";
/* eslint-disable @next/next/no-img-element -- Data Dragon CDN images */

import { useMemo, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { ChampionDetailDialog } from "@/components/ChampionDetailDialog";
import { ChampionIcon } from "@/components/ChampionIcon";
import { Dialog } from "@/components/Dialog";
import { Button, Segmented, StatTile, Toggle } from "@/components/ui";
import { championSplash } from "@/lib/assets";
import { LANE_LABELS, TAG_LABELS } from "@/lib/lanes";
import { storageKey } from "@/lib/persist";
import { newId } from "@/lib/random";
import { formatPercent } from "@/lib/text";
import { CHAMPION_TAGS, LANES, type Champion, type ChampionTag, type GameData, type Lane } from "@/lib/types";
import {
  championStatus,
  createGauntlet,
  currentChampion,
  gauntletStats,
  isFinished,
  poolChampions,
  recordAttempt,
  undoAttempt,
  type GauntletConfig,
  type GauntletRun,
} from "./logic";

interface GauntletState {
  runs: GauntletRun[];
  activeRunId: string | null;
  add: (run: GauntletRun) => void;
  select: (id: string) => void;
  remove: (id: string) => void;
  update: (id: string, change: (r: GauntletRun) => GauntletRun) => void;
}

const useGauntlet = create<GauntletState>()(
  persist(
    (set) => ({
      runs: [],
      activeRunId: null,
      add: (run) => set((s) => ({ runs: [run, ...s.runs], activeRunId: run.id })),
      select: (id) => set({ activeRunId: id }),
      remove: (id) =>
        set((s) => {
          const runs = s.runs.filter((r) => r.id !== id);
          return { runs, activeRunId: s.activeRunId === id ? (runs[0]?.id ?? null) : s.activeRunId };
        }),
      update: (id, change) => set((s) => ({ runs: s.runs.map((r) => (r.id === id ? change(r) : r)) })),
    }),
    { name: storageKey("gauntlet"), version: 1 },
  ),
);

type PoolKind = "all" | "tag" | "lane";

function poolLabel(config: GauntletConfig) {
  const p = config.pool;
  return p.kind === "all" ? "Tous les champions" : p.kind === "tag" ? `${TAG_LABELS[p.tag]}s` : `Rôle ${LANE_LABELS[p.lane]}`;
}

function NewGauntletForm({ champions, onCreate }: { champions: Champion[]; onCreate: (config: GauntletConfig, name: string) => void }) {
  const [kind, setKind] = useState<PoolKind>("tag");
  const [tag, setTag] = useState<ChampionTag>("Mage");
  const [lane, setLane] = useState<Lane>("MIDDLE");
  const [order, setOrder] = useState<GauntletConfig["order"]>("random");
  const [winRequired, setWinRequired] = useState(true);
  const config: GauntletConfig = {
    pool: kind === "all" ? { kind } : kind === "tag" ? { kind, tag } : { kind, lane },
    order,
    winRequired,
  };
  const count = poolChampions(champions, config.pool).length;

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        onCreate(config, poolLabel(config));
      }}
    >
      <div className="space-y-2">
        <span className="text-sm text-mute">Champions à affronter</span>
        <Segmented<PoolKind>
          label="Liste de champions"
          value={kind}
          onChange={setKind}
          options={[
            { value: "tag", label: "Une classe" },
            { value: "lane", label: "Un rôle" },
            { value: "all", label: "Tout le roster" },
          ]}
        />
        {kind === "tag" && (
          <Segmented<ChampionTag> label="Classe" value={tag} onChange={setTag} options={CHAMPION_TAGS.map((t) => ({ value: t, label: TAG_LABELS[t] }))} />
        )}
        {kind === "lane" && (
          <Segmented<Lane> label="Rôle" value={lane} onChange={setLane} options={LANES.map((l) => ({ value: l, label: LANE_LABELS[l] }))} />
        )}
      </div>
      <div className="space-y-2">
        <span className="text-sm text-mute">Ordre</span>
        <Segmented
          label="Ordre"
          value={order}
          onChange={setOrder}
          options={[
            { value: "random", label: "Aléatoire" },
            { value: "alphabetical", label: "Alphabétique" },
          ]}
        />
      </div>
      <Toggle
        label="Victoire obligatoire"
        hint="Tu restes sur un champion tant que tu n'as pas gagné avec. Sinon, une partie par champion."
        checked={winRequired}
        onChange={setWinRequired}
      />
      <Button type="submit" variant="primary" size="lg" className="w-full">
        Lancer le gauntlet ({count} champions)
      </Button>
    </form>
  );
}

export function GauntletApp({ data }: { data: GameData }) {
  const { runs, activeRunId, add, select, remove, update } = useGauntlet();
  const run = runs.find((r) => r.id === activeRunId) ?? runs[0];
  const [creating, setCreating] = useState(false);
  const [detail, setDetail] = useState<Champion | null>(null);
  const byKey = useMemo(() => new Map(data.champions.map((c) => [c.key, c])), [data.champions]);

  const create = (config: GauntletConfig, name: string) => {
    add(createGauntlet({ id: newId(), name, config, champions: data.champions, now: Date.now(), rng: Math.random }));
    setCreating(false);
  };

  if (!run) {
    return (
      <section className="panel mx-auto max-w-xl p-6 sm:p-8">
        <h2 className="mb-5 text-2xl font-bold">Prépare ton gauntlet</h2>
        <NewGauntletForm champions={data.champions} onCreate={create} />
      </section>
    );
  }

  const stats = gauntletStats(run);
  const currentKey = currentChampion(run);
  const current = currentKey !== null ? byKey.get(currentKey) : undefined;
  const triesOnCurrent = run.attempts.filter((a) => a.championKey === currentKey).length;
  const percent = stats.total ? stats.done / stats.total : 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-3">
        <select
          aria-label="Gauntlet actif"
          value={run.id}
          onChange={(e) => select(e.target.value)}
          className="min-h-11 max-w-64 rounded-sm border border-gold-lo bg-night px-3 font-display text-base font-semibold text-gold-hi"
        >
          {runs.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
        <span className="text-sm text-mute">
          {run.config.order === "random" ? "Ordre aléatoire" : "Ordre alphabétique"} · {run.config.winRequired ? "victoire obligatoire" : "une partie chacun"}
        </span>
        <div className="ml-auto flex gap-2">
          <Button size="sm" onClick={() => setCreating(true)}>
            Nouveau gauntlet
          </Button>
          <Button size="sm" variant="subtle" onClick={() => remove(run.id)}>
            Supprimer
          </Button>
        </div>
      </div>

      <section aria-label="Progression" className="gold-frame overflow-hidden bg-panel">
        <div className="px-5 pt-4">
          <div className="flex items-baseline justify-between text-sm">
            <span className="text-mute">Progression</span>
            <span className="font-display text-lg font-semibold text-gold-hi tabular-nums">
              {stats.done} / {stats.total}
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-night" role="progressbar" aria-valuenow={stats.done} aria-valuemin={0} aria-valuemax={stats.total}>
            <div className="h-full bg-gradient-to-r from-gold-lo to-gold transition-[width] duration-500" style={{ width: `${percent * 100}%` }} />
          </div>
        </div>
        {isFinished(run) || !current ? (
          <div className="px-6 py-14 text-center">
            <h2 className="text-3xl font-bold">Gauntlet terminé !</h2>
            <p className="mt-2 text-mute">
              {stats.total} champions en {stats.games} parties, {formatPercent(stats.winrate)} de victoires.
            </p>
          </div>
        ) : (
          <div className="mt-4 grid md:grid-cols-[1.4fr_1fr]">
            <button type="button" onClick={() => setDetail(current)} className="relative min-h-64 overflow-hidden bg-night md:min-h-72" aria-label={`Voir la fiche de ${current.name}`}>
              <img key={current.key} src={championSplash(current.id)} alt="" className="animate-reveal absolute inset-0 h-full w-full object-cover object-top" />
              <div className="absolute inset-0 bg-gradient-to-t from-panel via-transparent to-transparent md:bg-gradient-to-r md:from-transparent md:to-panel" />
            </button>
            <div className="flex flex-col justify-center gap-4 p-6">
              <div>
                <p className="eyebrow">Champion n°{stats.done + 1}</p>
                <h2 className="mt-1 text-4xl font-bold">{current.name}</h2>
                <p className="text-mute first-letter:uppercase">{current.title}</p>
                {triesOnCurrent > 0 && <p className="mt-2 text-sm text-mute">{triesOnCurrent} partie(s) déjà jouée(s) avec lui</p>}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="win" size="lg" onClick={() => update(run.id, (r) => recordAttempt(r, "win", Date.now()))}>
                  Victoire
                </Button>
                <Button variant="loss" size="lg" onClick={() => update(run.id, (r) => recordAttempt(r, "loss", Date.now()))}>
                  Défaite
                </Button>
              </div>
              <Button size="sm" variant="subtle" disabled={run.attempts.length === 0} onClick={() => update(run.id, undoAttempt)}>
                Annuler la dernière partie
              </Button>
            </div>
          </div>
        )}
      </section>

      <section className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <StatTile label="Parties" value={stats.games} />
        <StatTile label="Victoires" value={stats.wins} tone="win" />
        <StatTile label="Winrate" value={stats.games ? formatPercent(stats.winrate) : "—"} />
        <StatTile label="Le plus coriace" value={stats.toughest ? `${byKey.get(stats.toughest.championKey)?.name ?? "?"} (${stats.toughest.attempts})` : "—"} />
      </section>

      <section className="panel p-4">
        <h2 className="mb-3 font-sans text-sm font-semibold text-gold">La liste</h2>
        <ol className="grid grid-cols-[repeat(auto-fill,minmax(56px,1fr))] gap-2">
          {run.order.map((key, i) => {
            const c = byKey.get(key);
            if (!c) return null;
            const status = championStatus(run, key);
            return (
              <li key={key}>
                <button
                  type="button"
                  onClick={() => setDetail(c)}
                  aria-label={`${i + 1}. ${c.name}${status === "done" ? ", terminé" : status === "current" ? ", en cours" : ""}`}
                  className={`relative block w-full border ${status === "current" ? "border-gold shadow-[0_0_12px_rgb(200_170_110/0.4)]" : status === "done" ? "border-win/40" : "border-line"}`}
                >
                  <ChampionIcon champion={c} version={data.version} size={56} dimmed={status === "todo"} className="aspect-square h-auto! w-full!" />
                  {status === "done" && <span className="absolute top-0.5 right-1 text-sm font-bold text-win">✓</span>}
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      <Dialog open={creating} onClose={() => setCreating(false)} title="Nouveau gauntlet">
        <div className="p-6">
          <h2 className="mb-5 text-2xl font-bold">Nouveau gauntlet</h2>
          <NewGauntletForm champions={data.champions} onCreate={create} />
        </div>
      </Dialog>
      <ChampionDetailDialog champion={detail} version={data.version} open={!!detail} onClose={() => setDetail(null)} />
    </div>
  );
}
