"use client";
/* eslint-disable @next/next/no-img-element -- Data Dragon CDN images */

import { useMemo, useRef, useState } from "react";
import { ChampionDetailDialog } from "@/components/ChampionDetailDialog";
import { ChampionIcon } from "@/components/ChampionIcon";
import { Dialog } from "@/components/Dialog";
import { LaneIcon } from "@/components/LaneIcon";
import { Button, Segmented, StatTile } from "@/components/ui";
import { championSplash } from "@/lib/assets";
import { LANE_LABELS } from "@/lib/lanes";
import { downloadJson, readJsonFile } from "@/lib/persist";
import { newId } from "@/lib/random";
import { formatDate, formatPercent } from "@/lib/text";
import { LANES, type Champion, type GameData } from "@/lib/types";
import { ChampionPool } from "./ChampionPool";
import {
  computeStats,
  DEFAULT_RULES,
  eligibleChampions,
  isDead,
  isExcluded,
  livesLeft,
  recordGame,
  reroll,
  rerollsAvailable,
  revive,
  roll,
  toggleExcluded,
  toggleLane,
  undoLastGame,
  type NuzlockeRun,
} from "./logic";
import { RulesForm } from "./RulesForm";
import { useNuzlocke } from "./store";

type Tab = "pool" | "history" | "graveyard";
type Modal = { kind: "new" } | { kind: "rules" } | { kind: "delete" } | { kind: "champion"; champion: Champion } | null;

export function NuzlockeApp({ data }: { data: GameData }) {
  const { runs, activeRunId, createRun, selectRun, deleteRun, updateRun, importRuns } = useNuzlocke();
  const run = runs.find((r) => r.id === activeRunId) ?? runs[0];
  const [modal, setModal] = useState<Modal>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const close = () => setModal(null);

  if (!run) {
    return (
      <section className="panel mx-auto max-w-xl p-6 sm:p-8">
        <h2 className="text-2xl font-bold">Lance ta première run</h2>
        <p className="mt-2 mb-6 text-sm text-mute">
          Règle la difficulté, puis tire ton premier champion. Tu pourras changer les règles en cours de route.
        </p>
        <RulesForm initialName="Run #1" initialRules={DEFAULT_RULES} submitLabel="Commencer la run" onSubmit={(name, rules) => createRun(name, rules)} />
      </section>
    );
  }

  const update = (change: (r: NuzlockeRun) => NuzlockeRun) => updateRun(run.id, change);

  return (
    <div className="space-y-8">
      <RunBar
        runs={runs}
        run={run}
        onSelect={selectRun}
        onNew={() => setModal({ kind: "new" })}
        onRules={() => setModal({ kind: "rules" })}
        onDelete={() => setModal({ kind: "delete" })}
        onExport={() => downloadJson(`nuzlocke-${new Date().toISOString().slice(0, 10)}.json`, { version: 1, runs })}
        onImport={async (file) => {
          try {
            const parsed = (await readJsonFile(file)) as { runs?: NuzlockeRun[] };
            const added = importRuns(Array.isArray(parsed.runs) ? parsed.runs : []);
            setNotice(added ? `${added} run(s) importée(s).` : "Aucune run valide dans ce fichier.");
          } catch {
            setNotice("Ce fichier n'est pas un export valide.");
          }
        }}
      />
      {notice && (
        <p role="status" className="text-sm text-gold">
          {notice}{" "}
          <button type="button" className="text-mute underline" onClick={() => setNotice(null)}>
            OK
          </button>
        </p>
      )}

      <DrawStage
        run={run}
        data={data}
        onLanes={(lane) => update((r) => toggleLane(r, lane))}
        onRoll={() => update((r) => roll(r, data.champions, Math.random))}
        onReroll={() => update((r) => reroll(r, data.champions, Math.random))}
        onResult={(result) => update((r) => recordGame(r, result, { id: newId(), now: Date.now() }))}
        onUndo={() => update(undoLastGame)}
        onOpen={(champion) => setModal({ kind: "champion", champion })}
      />

      <RunDetails run={run} data={data} onSelect={(champion) => setModal({ kind: "champion", champion })} />

      <Dialog open={modal?.kind === "new"} onClose={close} title="Nouvelle run">
        <div className="p-6">
          <h2 className="mb-4 text-2xl font-bold">Nouvelle run</h2>
          <RulesForm
            initialName={`Run #${runs.length + 1}`}
            initialRules={run.rules}
            submitLabel="Créer la run"
            showCarryOver={run.excluded.length > 0}
            onSubmit={(name, rules, carry) => {
              createRun(name, rules, carry ? run.excluded : []);
              close();
            }}
          />
        </div>
      </Dialog>

      <Dialog open={modal?.kind === "rules"} onClose={close} title="Règles de la run">
        <div className="p-6">
          <h2 className="mb-1 text-2xl font-bold">Règles de la run</h2>
          <p className="mb-4 text-sm text-mute">Les changements s&apos;appliquent tout de suite, y compris aux vies déjà perdues.</p>
          <RulesForm
            initialName={run.name}
            initialRules={run.rules}
            submitLabel="Enregistrer"
            onSubmit={(name, rules) => {
              update((r) => ({ ...r, name, rules }));
              close();
            }}
          />
        </div>
      </Dialog>

      <Dialog open={modal?.kind === "delete"} onClose={close} title="Supprimer la run">
        <div className="space-y-4 p-6">
          <h2 className="text-2xl font-bold">Supprimer « {run.name} » ?</h2>
          <p className="text-sm text-mute">
            Ses {run.games.length} parties enregistrées seront perdues. Pense à l&apos;exporter avant si tu veux la garder.
          </p>
          <div className="flex justify-end gap-2">
            <Button onClick={close}>Annuler</Button>
            <Button
              variant="loss"
              onClick={() => {
                deleteRun(run.id);
                close();
              }}
            >
              Supprimer
            </Button>
          </div>
        </div>
      </Dialog>

      <ChampionDetailDialog
        champion={modal?.kind === "champion" ? modal.champion : null}
        version={data.version}
        open={modal?.kind === "champion"}
        onClose={close}
      >
        {modal?.kind === "champion" && <ChampionActions run={run} champion={modal.champion} onChange={update} />}
      </ChampionDetailDialog>
    </div>
  );
}

function RunBar({
  runs,
  run,
  onSelect,
  onNew,
  onRules,
  onDelete,
  onExport,
  onImport,
}: {
  runs: NuzlockeRun[];
  run: NuzlockeRun;
  onSelect: (id: string) => void;
  onNew: () => void;
  onRules: () => void;
  onDelete: () => void;
  onExport: () => void;
  onImport: (file: File) => void;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const r = run.rules;
  const summary = [
    `${r.lives} vie${r.lives > 1 ? "s" : ""}`,
    r.rollMode === "lane" ? "rôle tiré" : "champion tiré",
    r.rerollEveryWins ? `+1 reroll / ${r.rerollEveryWins} V` : null,
    r.fairRotation ? "rotation équitable" : null,
  ].filter(Boolean);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <label className="flex min-w-0 items-center gap-2">
        <span className="sr-only">Run active</span>
        <select
          value={run.id}
          onChange={(e) => onSelect(e.target.value)}
          className="min-h-11 max-w-64 truncate rounded-sm border border-gold-lo bg-night px-3 font-display text-base font-semibold text-gold-hi"
        >
          {runs.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
      </label>
      <span className="text-sm text-mute">{summary.join(" · ")}</span>
      <div className="ml-auto flex flex-wrap gap-2">
        <Button size="sm" onClick={onRules}>
          Règles
        </Button>
        <Button size="sm" onClick={onNew}>
          Nouvelle run
        </Button>
        <Button size="sm" variant="subtle" onClick={onExport}>
          Exporter
        </Button>
        <Button size="sm" variant="subtle" onClick={() => fileInput.current?.click()}>
          Importer
        </Button>
        <Button size="sm" variant="subtle" onClick={onDelete}>
          Supprimer
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onImport(file);
            e.target.value = "";
          }}
        />
      </div>
    </div>
  );
}

function DrawStage({
  run,
  data,
  onLanes,
  onRoll,
  onReroll,
  onResult,
  onUndo,
  onOpen,
}: {
  run: NuzlockeRun;
  data: GameData;
  onLanes: (lane: (typeof LANES)[number]) => void;
  onRoll: () => void;
  onReroll: () => void;
  onResult: (result: "win" | "loss") => void;
  onUndo: () => void;
  onOpen: (champion: Champion) => void;
}) {
  const eligible = eligibleChampions(run, data.champions).length;
  const alive = data.champions.filter((c) => !isExcluded(run, c.key) && !isDead(run, c.key)).length;
  const current = run.current ? data.champions.find((c) => c.key === run.current!.championKey) : undefined;
  const rerolls = rerollsAvailable(run);
  const last = run.games.at(-1);
  const lastChampion = last && data.champions.find((c) => c.key === last.championKey);

  return (
    <section aria-label="Tirage" className="gold-frame overflow-hidden bg-panel">
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
        <span className="mr-2 text-sm text-mute">Rôles joués</span>
        {LANES.map((lane) => {
          const on = run.activeLanes.includes(lane);
          return (
            <button
              key={lane}
              type="button"
              aria-pressed={on}
              onClick={() => onLanes(lane)}
              className={`flex min-h-10 items-center gap-1.5 rounded-sm border px-2.5 text-sm transition-colors ${
                on ? "border-gold/70 bg-gold/10 text-gold-hi" : "border-line text-faint hover:text-mute"
              }`}
            >
              <LaneIcon lane={lane} size={18} />
              {LANE_LABELS[lane]}
            </button>
          );
        })}
        <span className="ml-auto text-sm text-mute tabular-nums">
          {eligible} en lice · {rerolls} reroll{rerolls > 1 ? "s" : ""}
        </span>
      </div>

      {current ? (
        <div className="grid md:grid-cols-[1.4fr_1fr]">
          <button
            type="button"
            onClick={() => onOpen(current)}
            className="group relative min-h-64 overflow-hidden bg-night text-left md:min-h-80"
            aria-label={`Voir la fiche de ${current.name}`}
          >
            <img
              key={current.key}
              src={championSplash(current.id)}
              alt=""
              className="animate-reveal absolute inset-0 h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.02]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-panel via-panel/20 to-transparent md:bg-gradient-to-r md:from-transparent md:via-transparent md:to-panel" />
            <span className="absolute top-3 left-3 rounded-sm bg-abyss/75 px-2 py-1 text-xs text-gold">Voir la fiche</span>
          </button>
          <div className="flex flex-col justify-center gap-5 p-6">
            <div>
              {run.current?.lane && (
                <p className="eyebrow flex items-center gap-1.5">
                  <LaneIcon lane={run.current.lane} size={16} /> {LANE_LABELS[run.current.lane]}
                </p>
              )}
              <h2 className="mt-1 text-4xl font-bold">{current.name}</h2>
              <p className="text-mute first-letter:uppercase">{current.title}</p>
              <p className="mt-2 text-sm text-mute">
                {Math.max(0, livesLeft(run, current.key))} vie{livesLeft(run, current.key) > 1 ? "s" : ""} restante
                {livesLeft(run, current.key) > 1 ? "s" : ""}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="win" size="lg" onClick={() => onResult("win")}>
                Victoire
              </Button>
              <Button variant="loss" size="lg" onClick={() => onResult("loss")}>
                Défaite
              </Button>
            </div>
            <Button onClick={onReroll} disabled={rerolls <= 0 || eligible <= 1}>
              Reroll ({rerolls})
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-4 px-6 py-14 text-center">
          {alive === 0 ? (
            <>
              <h2 className="text-3xl font-bold">Run terminée</h2>
              <p className="max-w-md text-mute">Tous tes champions sont tombés. Consulte le cimetière, puis lance une nouvelle run.</p>
            </>
          ) : eligible === 0 ? (
            <>
              <h2 className="text-2xl font-bold">Plus personne pour ces rôles</h2>
              <p className="max-w-md text-mute">Active d&apos;autres rôles : il reste {alive} champions en vie dans la run.</p>
            </>
          ) : (
            <>
              <p className="eyebrow">Prochaine partie</p>
              <Button variant="primary" size="lg" onClick={onRoll} className="min-w-64">
                Tirer un champion
              </Button>
              <p className="text-sm text-mute">{eligible} champions peuvent tomber.</p>
            </>
          )}
        </div>
      )}

      {lastChampion && last && (
        <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-2 text-sm text-mute">
          <span>
            Dernière partie : {lastChampion.name} —{" "}
            <span className={last.result === "win" ? "text-win" : "text-loss"}>{last.result === "win" ? "victoire" : "défaite"}</span>
          </span>
          <Button size="sm" variant="subtle" onClick={onUndo} className="ml-auto">
            Annuler cette partie
          </Button>
        </div>
      )}
    </section>
  );
}

function RunDetails({ run, data, onSelect }: { run: NuzlockeRun; data: GameData; onSelect: (c: Champion) => void }) {
  const [tab, setTab] = useState<Tab>("pool");
  const stats = useMemo(() => computeStats(run, data.champions), [run, data.champions]);
  const byKey = useMemo(() => new Map(data.champions.map((c) => [c.key, c])), [data.champions]);

  return (
    <>
      <section aria-label="Statistiques" className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        <StatTile label="Parties" value={stats.games} />
        <StatTile label="Victoires · défaites" value={`${stats.wins} · ${stats.losses}`} />
        <StatTile label="Winrate" value={stats.games ? formatPercent(stats.winrate) : "—"} />
        <StatTile
          label="Série en cours"
          value={stats.streak ? `${stats.streak.count} ${stats.streak.result === "win" ? "V" : "D"}` : "—"}
          tone={stats.streak?.result}
        />
        <StatTile label="Meilleure série" value={stats.bestWinStreak ? `${stats.bestWinStreak} V` : "—"} />
        <StatTile label="En vie" value={`${stats.alive}/${stats.inRun}`} tone={stats.alive ? undefined : "loss"} />
      </section>

      <section>
        <Segmented
          label="Vue"
          value={tab}
          onChange={setTab}
          options={[
            { value: "pool", label: "Champions" },
            { value: "history", label: `Historique (${stats.games})` },
            { value: "graveyard", label: `Cimetière (${stats.dead})` },
          ]}
        />
        <div className="panel mt-3 p-4">
          {tab === "pool" && <ChampionPool run={run} champions={data.champions} version={data.version} onSelect={onSelect} />}
          {tab === "history" &&
            (run.games.length === 0 ? (
              <p className="text-sm text-mute">Aucune partie pour l&apos;instant.</p>
            ) : (
              <ol className="divide-y divide-line">
                {[...run.games].reverse().map((g) => {
                  const c = byKey.get(g.championKey);
                  if (!c) return null;
                  return (
                    <li key={g.id} className="flex items-center gap-3 py-2">
                      <ChampionIcon champion={c} version={data.version} size={36} />
                      <span className="min-w-0 flex-1 truncate">{c.name}</span>
                      {g.lane && <LaneIcon lane={g.lane} size={16} className="text-mute" labelled />}
                      <span className={`w-20 text-right text-sm font-semibold ${g.result === "win" ? "text-win" : "text-loss"}`}>
                        {g.result === "win" ? "Victoire" : "Défaite"}
                      </span>
                      <span className="hidden w-32 text-right text-xs text-mute sm:block">{formatDate(g.at)}</span>
                    </li>
                  );
                })}
              </ol>
            ))}
          {tab === "graveyard" &&
            (stats.graveyard.length === 0 ? (
              <p className="text-sm text-mute">Personne n&apos;est tombé. Pour l&apos;instant.</p>
            ) : (
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {stats.graveyard.map((g) => {
                  const c = byKey.get(g.championKey);
                  if (!c) return null;
                  return (
                    <li key={g.championKey}>
                      <button type="button" onClick={() => onSelect(c)} className="flex w-full items-center gap-3 border border-line bg-night p-2 text-left hover:border-loss/60">
                        <ChampionIcon champion={c} version={data.version} size={44} dimmed />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-ink">{c.name}</span>
                          <span className="text-xs text-mute">
                            {g.wins} V · {g.losses} D · tombé le {formatDate(g.diedAt)}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ))}
        </div>
      </section>
    </>
  );
}

function ChampionActions({ run, champion, onChange }: { run: NuzlockeRun; champion: Champion; onChange: (change: (r: NuzlockeRun) => NuzlockeRun) => void }) {
  const excluded = isExcluded(run, champion.key);
  const dead = isDead(run, champion.key);
  const games = run.games.filter((g) => g.championKey === champion.key);
  const wins = games.filter((g) => g.result === "win").length;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <p className="mr-auto text-sm text-mute">
        Dans cette run : {games.length ? `${wins} V · ${games.length - wins} D` : "jamais joué"}
        {!excluded && ` · ${dead ? "mort" : `${livesLeft(run, champion.key)} vie(s)`}`}
      </p>
      {dead && !excluded && (
        <Button variant="win" size="sm" onClick={() => onChange((r) => revive(r, champion.key))}>
          Ressusciter
        </Button>
      )}
      <Button size="sm" onClick={() => onChange((r) => toggleExcluded(r, champion.key))}>
        {excluded ? "Remettre dans la run" : "Exclure de la run"}
      </Button>
    </div>
  );
}
