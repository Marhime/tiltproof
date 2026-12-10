"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { storageKey } from "@/lib/persist";
import { newId } from "@/lib/random";
import type { Champion } from "@/lib/types";
import { createRun, type NuzlockeRules, type NuzlockeRun } from "./logic";

interface NuzlockeState {
  runs: NuzlockeRun[];
  activeRunId: string | null;
  createRun: (name: string, rules: NuzlockeRules, champions: Champion[]) => void;
  selectRun: (id: string) => void;
  deleteRun: (id: string) => void;
  updateRun: (id: string, change: (run: NuzlockeRun) => NuzlockeRun) => void;
  importRuns: (runs: NuzlockeRun[]) => number;
}

export const useNuzlocke = create<NuzlockeState>()(
  persist(
    (set) => ({
      runs: [],
      activeRunId: null,
      createRun: (name, rules, champions) =>
        set((s) => {
          const run = createRun({ id: newId(), name, rules, now: Date.now(), champions, rng: Math.random });
          return { runs: [run, ...s.runs], activeRunId: run.id };
        }),
      selectRun: (id) => set({ activeRunId: id }),
      deleteRun: (id) =>
        set((s) => {
          const runs = s.runs.filter((r) => r.id !== id);
          return { runs, activeRunId: s.activeRunId === id ? (runs[0]?.id ?? null) : s.activeRunId };
        }),
      updateRun: (id, change) => set((s) => ({ runs: s.runs.map((r) => (r.id === id ? change(r) : r)) })),
      importRuns: (incoming) => {
        let added = 0;
        set((s) => {
          const ids = new Set(s.runs.map((r) => r.id));
          const fresh = incoming.filter(isRun).map((r) => (ids.has(r.id) ? { ...r, id: newId() } : r));
          added = fresh.length;
          return { runs: [...fresh, ...s.runs], activeRunId: fresh[0]?.id ?? s.activeRunId };
        });
        return added;
      },
    }),
    {
      name: storageKey("nuzlocke"),
      // v2 = capture rules. Runs from the earlier draw-only version are not compatible.
      version: 2,
      migrate: () => ({ runs: [], activeRunId: null }),
    },
  ),
);

function isRun(value: unknown): value is NuzlockeRun {
  const r = value as NuzlockeRun;
  return !!r && typeof r.id === "string" && typeof r.name === "string" && Array.isArray(r.members) && Array.isArray(r.games) && !!r.rules && (r.phase === "starter" || r.phase === "playing");
}
