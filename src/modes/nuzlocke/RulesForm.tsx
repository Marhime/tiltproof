"use client";

import { useState } from "react";
import { Button, Segmented, Stepper, Toggle } from "@/components/ui";
import type { NuzlockeRules } from "./logic";

export function RulesForm({
  initialName,
  initialRules,
  submitLabel,
  showCarryOver,
  onSubmit,
}: {
  initialName: string;
  initialRules: NuzlockeRules;
  submitLabel: string;
  /** Offer to copy the excluded champions of the current run. */
  showCarryOver?: boolean;
  onSubmit: (name: string, rules: NuzlockeRules, carryOver: boolean) => void;
}) {
  const [name, setName] = useState(initialName);
  const [rules, setRules] = useState(initialRules);
  const [carryOver, setCarryOver] = useState(true);
  const patch = (p: Partial<NuzlockeRules>) => setRules((r) => ({ ...r, ...p }));

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(name.trim() || initialName, rules, carryOver);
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
        <legend className="mb-1 text-sm text-mute">Règles</legend>
        <Stepper label="Vies par champion" value={rules.lives} min={1} max={5} onChange={(lives) => patch({ lives })} />
        <Stepper label="Rerolls au départ" value={rules.startingRerolls} min={0} max={10} onChange={(startingRerolls) => patch({ startingRerolls })} />
        <div className="flex flex-wrap items-center justify-between gap-3 py-1">
          <span className="text-sm text-ink">+1 reroll toutes les</span>
          <Segmented
            label="Reroll gagné toutes les N victoires"
            value={rules.rerollEveryWins}
            onChange={(rerollEveryWins) => patch({ rerollEveryWins })}
            options={[
              { value: 0, label: "Jamais" },
              { value: 3, label: "3 V" },
              { value: 5, label: "5 V" },
              { value: 10, label: "10 V" },
            ]}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 py-1">
          <span className="text-sm text-ink">Tirage</span>
          <Segmented
            label="Mode de tirage"
            value={rules.rollMode}
            onChange={(rollMode) => patch({ rollMode })}
            options={[
              { value: "champion", label: "Champion" },
              { value: "lane", label: "Rôle puis champion" },
            ]}
          />
        </div>
        <Toggle
          label="Rotation équitable"
          hint="Le tirage favorise les champions les moins joués : tout le monde y passe."
          checked={rules.fairRotation}
          onChange={(fairRotation) => patch({ fairRotation })}
        />
        {showCarryOver && (
          <Toggle
            label="Reprendre les champions exclus"
            hint="Pratique si tu as exclu ceux que tu ne possèdes pas."
            checked={carryOver}
            onChange={setCarryOver}
          />
        )}
      </fieldset>

      <Button type="submit" variant="primary" size="lg" className="w-full">
        {submitLabel}
      </Button>
    </form>
  );
}
