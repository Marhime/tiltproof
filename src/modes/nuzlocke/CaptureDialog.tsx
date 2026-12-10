"use client";
/* eslint-disable @next/next/no-img-element -- Data Dragon CDN images */

import { useMemo, useState } from "react";
import { Dialog } from "@/components/Dialog";
import { Button } from "@/components/ui";
import { championSplash } from "@/lib/assets";
import { newId } from "@/lib/random";
import type { Champion, GameData, Lane } from "@/lib/types";
import { CaptureWheel } from "./CaptureWheel";
import { KillPicker } from "./KillPicker";
import { captureCandidates, drawCapture, isAlive, suggestBuild, type GameInput, type KillEntry, type NuzlockeRun } from "./logic";
import { MemberForm } from "./Members";

type Step = { kind: "kills" } | { kind: "spin"; result: number; jitter: number } | { kind: "reveal"; result: number };

/** After a won capture round: note the kills, spin the wheel, name the new champion. */
export function CaptureDialog({
  open,
  run,
  data,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  run: NuzlockeRun;
  data: GameData;
  onCancel: () => void;
  onConfirm: (kills: KillEntry[], capture: GameInput["capture"]) => void;
}) {
  const [kills, setKills] = useState<KillEntry[]>([]);
  const [step, setStep] = useState<Step>({ kind: "kills" });
  const byKey = useMemo(() => new Map(data.champions.map((c) => [c.key, c])), [data.champions]);
  const owned = useMemo(() => new Set(run.members.filter(isAlive).map((m) => m.championKey)), [run.members]);
  const candidates = captureCandidates(run, kills, run.rules.captureWeighting);
  const total = candidates.reduce((s, c) => s + c.weight, 0);

  const reset = () => {
    setKills([]);
    setStep({ kind: "kills" });
  };
  const close = () => {
    reset();
    onCancel();
  };

  return (
    <Dialog open={open} onClose={step.kind === "spin" ? () => {} : close} title="Round de capture" wide>
      <div className="space-y-5 p-6">
        {step.kind === "kills" && (
          <>
            <div>
              <p className="eyebrow">Victoire sur un round de capture</p>
              <h2 className="mt-1 text-2xl font-bold">Qui as-tu tué ?</h2>
              <p className="mt-1 text-sm text-mute">
                Ajoute chaque champion adverse que tu as tué toi-même (les assistances ne comptent pas).{" "}
                {run.rules.captureWeighting === "kills" ? "Plus tu l'as tué, plus il a de chances de sortir." : "Chaque champion tué a la même chance."}
              </p>
            </div>
            <KillPicker champions={data.champions} version={data.version} kills={kills} owned={owned} onChange={setKills} />
            {candidates.length > 0 && (
              <ul className="flex flex-wrap gap-2 text-sm text-mute" aria-label="Chances de capture">
                {candidates.map((c) => (
                  <li key={c.championKey} className="rounded-sm bg-night px-2 py-1">
                    {byKey.get(c.championKey)?.name} <span className="text-gold-hi tabular-nums">{Math.round((c.weight / total) * 100)} %</span>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex flex-wrap gap-2">
              <Button
                variant="primary"
                size="lg"
                className="flex-1"
                disabled={candidates.length === 0}
                onClick={() => {
                  const result = drawCapture(candidates, Math.random);
                  if (result !== null) setStep({ kind: "spin", result, jitter: Math.random() - 0.5 });
                }}
              >
                Lancer la roue
              </Button>
              <Button
                size="lg"
                onClick={() => {
                  onConfirm(kills, null);
                  reset();
                }}
              >
                Aucune capture possible
              </Button>
            </div>
          </>
        )}

        {step.kind === "spin" && (
          <div className="space-y-4 py-2 text-center">
            <h2 className="text-2xl font-bold">La roue tourne…</h2>
            <CaptureWheel
              candidates={candidates}
              champions={byKey}
              version={data.version}
              result={step.result}
              jitter={step.jitter}
              onDone={() => setStep({ kind: "reveal", result: step.result })}
            />
          </div>
        )}

        {step.kind === "reveal" && (
          <Reveal
            champion={byKey.get(step.result)!}
            onConfirm={(value) => {
              onConfirm(kills, { uid: newId(), championKey: step.result, ...value });
              reset();
            }}
          />
        )}
      </div>
    </Dialog>
  );
}

function Reveal({ champion, onConfirm }: { champion: Champion; onConfirm: (v: { nickname: string; build: string; lane: Lane | null }) => void }) {
  const [initial] = useState(() => ({ nickname: champion.name, build: suggestBuild(champion, Math.random), lane: champion.lanes[0] ?? null }));
  return (
    <div className="space-y-5">
      <div className="animate-reveal relative -mx-6 -mt-6 aspect-[16/7] min-h-40 overflow-hidden bg-night">
        <img src={championSplash(champion.id)} alt="" className="absolute inset-0 h-full w-full object-cover object-top" />
        <div className="absolute inset-0 bg-gradient-to-t from-panel to-transparent" />
        <div className="absolute bottom-3 left-6">
          <p className="eyebrow">Capturé !</p>
          <h2 className="text-4xl font-bold">{champion.name}</h2>
        </div>
      </div>
      <p className="text-sm text-mute">Donne-lui un surnom et note le build que jouait ton adversaire : c&apos;est celui que tu devras jouer.</p>
      <MemberForm champion={champion} initial={initial} submitLabel="Valider la capture" onSubmit={onConfirm} />
    </div>
  );
}
