"use client";
/* eslint-disable @next/next/no-img-element -- Data Dragon CDN images */

import { useMemo, useRef, useState } from "react";
import { ChampionDetailDialog } from "@/components/ChampionDetailDialog";
import { ChampionIcon } from "@/components/ChampionIcon";
import { Dialog } from "@/components/Dialog";
import { LaneIcon } from "@/components/LaneIcon";
import { Button, Segmented, StatTile } from "@/components/ui";
import { championLoading } from "@/lib/assets";
import { LANE_LABELS } from "@/lib/lanes";
import { downloadJson, readJsonFile } from "@/lib/persist";
import { newId } from "@/lib/random";
import { formatDate, formatPercent } from "@/lib/text";
import type { Champion, GameData } from "@/lib/types";
import { CaptureDialog } from "./CaptureDialog";
import {
  canPlay,
  captureStatus,
  chooseStarter,
  computeStats,
  DEFAULT_RULES,
  editMember,
  goneOf,
  graveyardOf,
  isOver,
  levelOf,
  memberByUid,
  moveMember,
  pcOf,
  recordGame,
  rerollStarters,
  starterRerollsLeft,
  teamOf,
  undo,
  winsOf,
  type GameInput,
  type LogEntry,
  type Member,
  type NuzlockeRun,
  type StarterOffer,
} from "./logic";
import { BuildChip, MemberCard, MemberForm } from "./Members";
import { RulesForm } from "./RulesForm";
import { useNuzlocke } from "./store";

type Modal = { kind: "new" } | { kind: "rules" } | { kind: "delete" } | { kind: "member"; uid: string } | null;

export function NuzlockeApp({ data }: { data: GameData }) {
  const { runs, activeRunId, createRun, selectRun, deleteRun, updateRun, importRuns } = useNuzlocke();
  const run = runs.find((r) => r.id === activeRunId) ?? runs[0];
  const [modal, setModal] = useState<Modal>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const byKey = useMemo(() => new Map(data.champions.map((c) => [c.key, c])), [data.champions]);
  const close = () => setModal(null);

  if (!run) {
    return (
      <section className="panel mx-auto max-w-xl p-6 sm:p-8">
        <h2 className="text-2xl font-bold">Lance ta première run</h2>
        <p className="mt-2 mb-6 text-sm text-mute">Les règles par défaut suivent le concept d&apos;origine. Tu pourras les ajuster en cours de route.</p>
        <RulesForm initialName="Run #1" initialRules={DEFAULT_RULES} submitLabel="Choisir mon starter" onSubmit={(name, rules) => createRun(name, rules, data.champions)} />
      </section>
    );
  }

  const update = (change: (r: NuzlockeRun) => NuzlockeRun) => updateRun(run.id, change);
  const openMember = modal?.kind === "member" ? memberByUid(run, modal.uid) : undefined;

  return (
    <div className="space-y-8">
      <RunBar
        runs={runs}
        run={run}
        onSelect={selectRun}
        onNew={() => setModal({ kind: "new" })}
        onRules={() => setModal({ kind: "rules" })}
        onDelete={() => setModal({ kind: "delete" })}
        onExport={() => downloadJson(`nuzlocke-${new Date().toISOString().slice(0, 10)}.json`, { version: 2, runs })}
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

      {run.phase === "starter" ? (
        <StarterPicker run={run} data={data} byKey={byKey} onChange={update} />
      ) : (
        <>
          {isOver(run) ? <RunOver run={run} onNew={() => setModal({ kind: "new" })} onUndo={() => update(undo)} /> : <GamePanel run={run} data={data} byKey={byKey} onChange={update} />}
          <TeamSection run={run} data={data} byKey={byKey} onOpen={(uid) => setModal({ kind: "member", uid })} onChange={update} />
          <RunLog run={run} data={data} byKey={byKey} onOpen={(uid) => setModal({ kind: "member", uid })} />
        </>
      )}

      <Dialog open={modal?.kind === "new"} onClose={close} title="Nouvelle run">
        <div className="p-6">
          <h2 className="mb-4 text-2xl font-bold">Nouvelle run</h2>
          <RulesForm
            initialName={`Run #${runs.length + 1}`}
            initialRules={run.rules}
            submitLabel="Choisir mon starter"
            onSubmit={(name, rules) => {
              createRun(name, rules, data.champions);
              close();
            }}
          />
        </div>
      </Dialog>

      <Dialog open={modal?.kind === "rules"} onClose={close} title="Règles de la run">
        <div className="p-6">
          <h2 className="mb-1 text-2xl font-bold">Règles de la run</h2>
          <p className="mb-4 text-sm text-mute">Les changements s&apos;appliquent tout de suite à la run en cours.</p>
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
          <p className="text-sm text-mute">Ses {run.games.length} parties et toute son équipe seront perdues. Exporte-la avant si tu veux la garder.</p>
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

      <ChampionDetailDialog champion={openMember ? (byKey.get(openMember.championKey) ?? null) : null} version={data.version} open={!!openMember} onClose={close}>
        {openMember && <MemberPanel key={openMember.uid} run={run} member={openMember} champion={byKey.get(openMember.championKey)!} onChange={update} />}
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
    `${r.placementGames} placements`,
    r.captureTrigger === "lp" ? `capture / ${r.lpPerCapture} LP` : `capture / ${r.winsPerCapture} V`,
    `équipe de ${r.teamSize}`,
  ];
  return (
    <div className="flex flex-wrap items-center gap-3">
      <select
        aria-label="Run active"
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

function StarterPicker({
  run,
  data,
  byKey,
  onChange,
}: {
  run: NuzlockeRun;
  data: GameData;
  byKey: Map<number, Champion>;
  onChange: (change: (r: NuzlockeRun) => NuzlockeRun) => void;
}) {
  const [chosen, setChosen] = useState<StarterOffer | null>(null);
  const champion = chosen ? byKey.get(chosen.championKey) : undefined;
  const rerolls = starterRerollsLeft(run);
  return (
    <section aria-label="Choix du starter" className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <p className="eyebrow">Étape 1</p>
          <h2 className="text-3xl font-bold">Choisis ton starter</h2>
          <p className="text-sm text-mute">Il arrive avec un rôle et un build imposés. Tu commences avec lui seul : s&apos;il perd, la run s&apos;arrête.</p>
        </div>
        <Button className="ml-auto" disabled={rerolls <= 0} onClick={() => onChange((r) => rerollStarters(r, data.champions, Math.random))}>
          Relancer les starters ({rerolls})
        </Button>
      </div>
      <ul className="grid gap-4 sm:grid-cols-3">
        {run.starterOffers.map((offer, i) => {
          const c = byKey.get(offer.championKey);
          if (!c) return null;
          return (
            <li key={`${offer.championKey}-${i}`} className="animate-reveal" style={{ animationDelay: `${i * 100}ms` }}>
              <button
                type="button"
                onClick={() => setChosen(offer)}
                className="group gold-frame flex w-full flex-col overflow-hidden bg-panel text-left transition-colors hover:border-gold"
              >
                <span className="relative block aspect-[308/400] overflow-hidden bg-night">
                  <img src={championLoading(c.id)} alt="" className="absolute inset-0 h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105" />
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-panel to-transparent px-4 pt-12 pb-3">
                    <span className="block font-display text-2xl font-bold text-gold-hi">{c.name}</span>
                  </span>
                </span>
                <span className="flex items-center gap-2 px-4 py-3 text-sm">
                  <LaneIcon lane={offer.lane} size={16} className="text-gold" />
                  {LANE_LABELS[offer.lane]}
                  <span className="ml-auto">
                    <BuildChip build={offer.build} />
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <Dialog open={!!chosen} onClose={() => setChosen(null)} title="Ton starter">
        {chosen && champion && (
          <div className="p-6">
            <p className="eyebrow">Ton starter</p>
            <h2 className="mb-4 text-3xl font-bold">{champion.name}</h2>
            <MemberForm
              champion={champion}
              initial={{ nickname: champion.name, build: chosen.build, lane: chosen.lane }}
              submitLabel="Commencer la run"
              onSubmit={(v) => {
                onChange((r) => chooseStarter(r, { ...chosen, lane: v.lane ?? chosen.lane }, { uid: newId(), nickname: v.nickname, build: v.build, now: Date.now() }));
                setChosen(null);
              }}
            />
          </div>
        )}
      </Dialog>
    </section>
  );
}

function CaptureBanner({ run }: { run: NuzlockeRun }) {
  const s = captureStatus(run);
  if (s.ready) {
    return (
      <p className="flex flex-wrap items-center gap-2 rounded-sm border border-gold bg-gold/10 px-3 py-2 text-sm text-gold-hi">
        <span className="font-display font-bold">Round de capture</span>
        <span className="text-mute">Gagne et capture un champion que tu as tué. Perds et tu ne captures personne.</span>
      </p>
    );
  }
  const text = s.inPlacements
    ? "La première partie ne capture pas. Les suivantes, si."
    : s.lpMissing !== null
      ? `Prochaine capture dans ${s.lpMissing} LP`
      : `Prochaine capture dans ${s.winsMissing} victoire${(s.winsMissing ?? 0) > 1 ? "s" : ""}`;
  return <p className="text-sm text-mute">{text}</p>;
}

function GamePanel({
  run,
  data,
  byKey,
  onChange,
}: {
  run: NuzlockeRun;
  data: GameData;
  byKey: Map<number, Champion>;
  onChange: (change: (r: NuzlockeRun) => NuzlockeRun) => void;
}) {
  const team = teamOf(run);
  const playable = team.filter((m) => canPlay(run, m));
  const [picked, setPicked] = useState<string | null>(null);
  const selected = playable.find((m) => m.uid === picked) ?? (playable.length === 1 ? playable[0] : undefined);
  const [lp, setLp] = useState("");
  const [capturing, setCapturing] = useState(false);
  const status = captureStatus(run);
  const askLp = run.rules.captureTrigger === "lp" && !status.inPlacements;
  const last = run.games.at(-1);

  const record = (result: GameInput["result"], extra: Partial<GameInput> = {}) => {
    const lpValue = askLp && lp.trim() !== "" && !Number.isNaN(Number(lp)) ? Math.round(Number(lp)) : null;
    onChange((r) =>
      recordGame(r, { memberUid: result === "void" ? null : (selected?.uid ?? null), result, lp: lpValue, kills: [], capture: null, ...extra }, { id: newId(), now: Date.now() }),
    );
    setLp("");
    setPicked(null);
  };

  return (
    <section aria-label="Prochaine partie" className="gold-frame space-y-4 bg-panel p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-2xl font-bold">Prochaine partie</h2>
        <span className="text-sm text-mute tabular-nums">
          {status.inPlacements ? `Placement ${status.placementPlayed + 1} / ${run.rules.placementGames}` : `Partie ${status.placementPlayed + 1}`}
        </span>
      </div>
      <CaptureBanner run={run} />

      {team.length === 0 ? (
        <p className="text-sm text-loss">Ton équipe est vide : fais revenir un champion du PC pour jouer.</p>
      ) : (
        <div role="radiogroup" aria-label="Champion joué" className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {team.map((m) => (
            <MemberCard
              key={m.uid}
              run={run}
              member={m}
              champion={byKey.get(m.championKey)!}
              version={data.version}
              selectable
              selected={selected?.uid === m.uid}
              onSelect={() => setPicked(m.uid)}
            />
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-end gap-2">
        {askLp && (
          <label className="mr-2">
            <span className="block text-xs text-mute">LP de la partie</span>
            <input
              inputMode="numeric"
              value={lp}
              onChange={(e) => setLp(e.target.value.replace(/[^\d-]/g, ""))}
              placeholder="+21 ou -18"
              className="mt-1 block min-h-11 w-32 rounded-sm border border-line bg-night px-3 text-base text-ink tabular-nums focus:border-gold"
            />
          </label>
        )}
        <Button variant="win" size="lg" disabled={!selected} onClick={() => (status.ready ? setCapturing(true) : record("win"))}>
          Victoire
        </Button>
        <Button variant="loss" size="lg" disabled={!selected} onClick={() => record("loss")}>
          Défaite
        </Button>
        <Button size="lg" variant="subtle" onClick={() => record("void")} title="Ton champion était banni ou pris : la partie ne compte pas">
          Partie à vide
        </Button>
      </div>
      {!selected && team.length > 0 && <p className="text-xs text-mute">Choisis le champion que tu as joué.</p>}
      {selected && (
        <p className="text-xs text-mute">
          Défaite = {selected.nickname} meurt. Partie à vide = ton champion était banni ou pris, rien ne change.
        </p>
      )}
      {last && (
        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3 text-sm text-mute">
          <span>
            Dernière partie :{" "}
            {last.result === "void" ? "à vide" : <span className={last.result === "win" ? "text-win" : "text-loss"}>{last.result === "win" ? "victoire" : "défaite"}</span>}
            {last.capturedUid && ` · capture de ${memberByUid(run, last.capturedUid)?.nickname}`}
          </span>
          <Button size="sm" variant="subtle" className="ml-auto" disabled={!run.previous} onClick={() => onChange(undo)}>
            Annuler cette partie
          </Button>
        </div>
      )}

      <CaptureDialog
        open={capturing}
        run={run}
        data={data}
        onCancel={() => setCapturing(false)}
        onConfirm={(kills, capture) => {
          record("win", { kills, capture });
          setCapturing(false);
        }}
      />
    </section>
  );
}

function TeamSection({
  run,
  data,
  byKey,
  onOpen,
  onChange,
}: {
  run: NuzlockeRun;
  data: GameData;
  byKey: Map<number, Champion>;
  onOpen: (uid: string) => void;
  onChange: (change: (r: NuzlockeRun) => NuzlockeRun) => void;
}) {
  const team = teamOf(run);
  const pc = pcOf(run);
  const stats = computeStats(run);
  const full = team.length >= run.rules.teamSize;
  return (
    <>
      <section aria-label="Statistiques" className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        <StatTile label="Parties" value={stats.games} />
        <StatTile label="Victoires · défaites" value={`${stats.wins} · ${stats.losses}`} />
        <StatTile label="Winrate" value={stats.games ? formatPercent(stats.winrate) : "—"} />
        <StatTile label="Série en cours" value={stats.streak ? `${stats.streak.count} ${stats.streak.result === "win" ? "V" : "D"}` : "—"} tone={stats.streak?.result} />
        <StatTile label="Captures · morts" value={`${stats.captures} · ${stats.deaths}`} />
        <StatTile label={run.rules.captureTrigger === "lp" ? "LP notés" : "Meilleure série"} value={run.rules.captureTrigger === "lp" ? `${stats.lp > 0 ? "+" : ""}${stats.lp}` : `${stats.bestWinStreak} V`} />
      </section>

      <section aria-labelledby="team-title" className="space-y-3">
        <h2 id="team-title" className="text-2xl font-bold">
          Équipe <span className="font-sans text-base font-normal text-mute">{team.length}/{run.rules.teamSize}</span>
        </h2>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {team.map((m) => (
            <li key={m.uid}>
              <MemberCard run={run} member={m} champion={byKey.get(m.championKey)!} version={data.version} onOpen={() => onOpen(m.uid)} />
            </li>
          ))}
          {Array.from({ length: Math.max(0, run.rules.teamSize - team.length) }, (_, i) => (
            <li key={`empty-${i}`} aria-hidden="true" className="hidden min-h-20 border border-dashed border-line sm:block" />
          ))}
        </ul>
      </section>

      <section aria-labelledby="pc-title" className="space-y-3">
        <h2 id="pc-title" className="text-xl font-bold">
          PC <span className="font-sans text-base font-normal text-mute">{pc.length}</span>
        </h2>
        {pc.length === 0 ? (
          <p className="text-sm text-mute">Les captures arrivent ici quand l&apos;équipe est pleine.</p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {pc.map((m) => (
              <li key={m.uid} className="flex items-stretch gap-2">
                <div className="min-w-0 flex-1">
                  <MemberCard run={run} member={m} champion={byKey.get(m.championKey)!} version={data.version} onOpen={() => onOpen(m.uid)} />
                </div>
                <Button size="sm" disabled={full} title={full ? "L'équipe est pleine : envoie d'abord un champion au PC" : undefined} onClick={() => onChange((r) => moveMember(r, m.uid, "team", Date.now()))}>
                  → Équipe
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function logText(entry: LogEntry, champion: Champion | undefined): string {
  const who = entry.nickname ? `${entry.nickname}${champion && champion.name !== entry.nickname ? ` (${champion.name})` : ""}` : "";
  switch (entry.kind) {
    case "start":
      return `Début de la run avec ${who}`;
    case "win":
      return `Victoire avec ${who}`;
    case "loss":
      return `Défaite : ${who} est tombé au combat`;
    case "void":
      return "Partie à vide, elle ne compte pas";
    case "capture":
      return `${who} a été capturé !`;
    case "no-capture":
      return "Round de capture sans capture";
    case "leave":
      return `${who} se sentait délaissé et s'en va`;
    case "to-team":
      return `${who} rejoint l'équipe`;
    case "to-pc":
      return `${who} part au PC`;
  }
}

const LOG_TONE: Partial<Record<LogEntry["kind"], string>> = { win: "text-win", loss: "text-loss", capture: "text-gold-hi", leave: "text-[#e8a33d]" };

function RunLog({ run, data, byKey, onOpen }: { run: NuzlockeRun; data: GameData; byKey: Map<number, Champion>; onOpen: (uid: string) => void }) {
  const [tab, setTab] = useState<"log" | "dead" | "gone">("log");
  const dead = graveyardOf(run);
  const gone = goneOf(run);
  const list = (members: Member[], empty: string) =>
    members.length === 0 ? (
      <p className="text-sm text-mute">{empty}</p>
    ) : (
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {members.map((m) => {
          const c = byKey.get(m.championKey);
          if (!c) return null;
          return (
            <li key={m.uid}>
              <button type="button" onClick={() => onOpen(m.uid)} className="flex w-full items-center gap-3 border border-line bg-night p-2 text-left hover:border-gold-lo">
                <ChampionIcon champion={c} version={data.version} size={44} dimmed />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-ink">{m.nickname}</span>
                  <span className="text-xs text-mute">
                    {c.name} · Nv. {levelOf(run, m.uid)} · {m.fate ? formatDate(m.fate.at) : ""}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    );

  return (
    <section>
      <Segmented
        label="Historique de la run"
        value={tab}
        onChange={setTab}
        options={[
          { value: "log", label: "Journal" },
          { value: "dead", label: `Cimetière (${dead.length})` },
          { value: "gone", label: `Partis (${gone.length})` },
        ]}
      />
      <div className="panel mt-3 p-4">
        {tab === "log" && (
          <ol className="divide-y divide-line">
            {[...run.log].reverse().map((entry, i) => {
              const c = entry.championKey !== undefined ? byKey.get(entry.championKey) : undefined;
              return (
                <li key={i} className="flex items-center gap-3 py-2 text-sm">
                  {c ? <ChampionIcon champion={c} version={data.version} size={28} /> : <span className="h-7 w-7 shrink-0" />}
                  <span className={`min-w-0 flex-1 ${LOG_TONE[entry.kind] ?? "text-ink"}`}>{logText(entry, c)}</span>
                  <span className="hidden text-xs text-mute sm:block">{formatDate(entry.at)}</span>
                </li>
              );
            })}
          </ol>
        )}
        {tab === "dead" && list(dead, "Personne n'est tombé. Pour l'instant.")}
        {tab === "gone" && list(gone, "Aucun champion n'est parti. Continue de tous les faire jouer.")}
      </div>
    </section>
  );
}

function RunOver({ run, onNew, onUndo }: { run: NuzlockeRun; onNew: () => void; onUndo: () => void }) {
  const stats = computeStats(run);
  return (
    <section className="gold-frame bg-panel px-6 py-12 text-center">
      <p className="eyebrow">Fin de la run</p>
      <h2 className="mt-2 text-4xl font-bold">Plus aucun champion debout</h2>
      <p className="mx-auto mt-3 max-w-md text-mute">
        {stats.games} parties, {stats.wins} victoires, {stats.captures} capture{stats.captures > 1 ? "s" : ""}. Le journal raconte toute l&apos;aventure.
      </p>
      <div className="mt-6 flex justify-center gap-2">
        <Button variant="primary" size="lg" onClick={onNew}>
          Nouvelle run
        </Button>
        {run.previous && <Button onClick={onUndo}>Annuler la dernière partie</Button>}
      </div>
    </section>
  );
}

function MemberPanel({ run, member, champion, onChange }: { run: NuzlockeRun; member: Member; champion: Champion; onChange: (change: (r: NuzlockeRun) => NuzlockeRun) => void }) {
  const games = run.games.filter((g) => g.memberUid === member.uid).length;
  const wins = winsOf(run, member.uid);
  const teamFull = teamOf(run).length >= run.rules.teamSize;
  const [editing, setEditing] = useState(false);
  return (
    <div className="space-y-4">
      <p className="text-sm text-mute">
        <span className="font-semibold text-gold-hi">{member.nickname}</span> · Nv. {levelOf(run, member.uid)} · {wins} V · {games - wins} D ·{" "}
        {member.origin === "starter" ? "starter" : "capturé"} le {formatDate(member.joinedAt)}
        {member.fate && ` · ${member.fate.kind === "dead" ? "mort" : "parti"} le ${formatDate(member.fate.at)}`}
      </p>
      {editing ? (
        <MemberForm
          champion={champion}
          initial={{ nickname: member.nickname, build: member.build, lane: member.lane }}
          submitLabel="Enregistrer"
          onSubmit={(v) => {
            onChange((r) => editMember(r, member.uid, v));
            setEditing(false);
          }}
        />
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => setEditing(true)}>
            Renommer · build · rôle
          </Button>
          {!member.fate && member.place === "team" && (
            <Button size="sm" onClick={() => onChange((r) => moveMember(r, member.uid, "pc", Date.now()))}>
              Envoyer au PC
            </Button>
          )}
          {!member.fate && member.place === "pc" && (
            <Button size="sm" disabled={teamFull} onClick={() => onChange((r) => moveMember(r, member.uid, "team", Date.now()))}>
              Mettre dans l&apos;équipe
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
