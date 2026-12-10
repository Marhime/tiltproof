"use client";

import { useState } from "react";
import { Button, Segmented, Stepper, Toggle } from "@/components/ui";
import { DEFAULT_RULES, type NuzlockeRules } from "./logic";

const off = (v: number) => (v === 0 ? "Désactivé" : String(v));

export function RulesForm({
  initialName,
  initialRules,
  submitLabel,
  onSubmit,
}: {
  initialName: string;
  initialRules: NuzlockeRules;
  submitLabel: string;
  onSubmit: (name: string, rules: NuzlockeRules) => void;
}) {
  const [name, setName] = useState(initialName);
  const [rules, setRules] = useState(initialRules);
  const patch = (p: Partial<NuzlockeRules>) => setRules((r) => ({ ...r, ...p }));

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(name.trim() || initialName, rules);
      }}
    >
      <label className="block">
        <span className="text-sm text-mute">Nom de la run</span>
        <input
          value={name}
          maxLength={40}
          onChange={(e) => setName(e.target.value)}
          className="mt-1 block min-h-11 w-full rounded-sm border border-line bg-night px-3 text-base text-ink focus:border-gold"
        />
      </label>

      <fieldset className="space-y-1">
        <legend className="mb-1 font-semibold text-gold">Captures</legend>
        <Stepper label="Parties de placement (capture à chaque partie)" value={rules.placementGames} min={0} max={10} onChange={(placementGames) => patch({ placementGames })} />
        <Toggle label="La 1re partie est déjà une capture" checked={rules.captureFirstGame} onChange={(captureFirstGame) => patch({ captureFirstGame })} />
        <div className="flex flex-wrap items-center justify-between gap-3 py-1">
          <span className="text-sm text-ink">Ensuite, une capture tous les</span>
          <Segmented
            label="Déclencheur des captures après les placements"
            value={rules.captureTrigger}
            onChange={(captureTrigger) => patch({ captureTrigger })}
            options={[
              { value: "lp", label: "X LP gagnés" },
              { value: "wins", label: "X victoires" },
            ]}
          />
        </div>
        {rules.captureTrigger === "lp" ? (
          <Stepper label="LP par capture" value={rules.lpPerCapture} min={25} max={300} onChange={(lpPerCapture) => patch({ lpPerCapture })} format={(v) => `${v} LP`} />
        ) : (
          <Stepper label="Victoires par capture" value={rules.winsPerCapture} min={1} max={10} onChange={(winsPerCapture) => patch({ winsPerCapture })} />
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 py-1">
          <span className="text-sm text-ink">Roue de capture</span>
          <Segmented
            label="Chances sur la roue de capture"
            value={rules.captureWeighting}
            onChange={(captureWeighting) => patch({ captureWeighting })}
            options={[
              { value: "kills", label: "Selon les kills" },
              { value: "uniform", label: "Égales" },
            ]}
          />
        </div>
      </fieldset>

      <fieldset className="space-y-1">
        <legend className="mb-1 font-semibold text-gold">Équipe</legend>
        <Stepper label="Places dans l'équipe" value={rules.teamSize} min={1} max={10} onChange={(teamSize) => patch({ teamSize })} />
        <Stepper label="Obéissance : parties d'affilée max" value={rules.obedienceLimit} min={0} max={10} onChange={(obedienceLimit) => patch({ obedienceLimit })} format={off} />
        <Stepper label="Mécontent après X parties sur le banc" value={rules.neglectWarning} min={0} max={20} onChange={(neglectWarning) => patch({ neglectWarning })} format={off} />
        <Stepper label="Part après X parties sur le banc" value={rules.neglectLeave} min={0} max={30} onChange={(neglectLeave) => patch({ neglectLeave })} format={off} />
      </fieldset>

      <fieldset className="space-y-1">
        <legend className="mb-1 font-semibold text-gold">Starter</legend>
        <Stepper label="Starters proposés" value={rules.starterChoices} min={1} max={6} onChange={(starterChoices) => patch({ starterChoices })} />
        <Stepper label="Relances du starter" value={rules.starterRerolls} min={0} max={5} onChange={(starterRerolls) => patch({ starterRerolls })} />
      </fieldset>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="primary" size="lg" className="flex-1">
          {submitLabel}
        </Button>
        <Button onClick={() => setRules(DEFAULT_RULES)}>Règles par défaut</Button>
      </div>
    </form>
  );
}
