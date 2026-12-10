"use client";

import { useState } from "react";
import { ChampionIcon } from "@/components/ChampionIcon";
import { LaneIcon } from "@/components/LaneIcon";
import { Button, Segmented } from "@/components/ui";
import { LANE_LABELS } from "@/lib/lanes";
import { LANES, type Champion, type Lane } from "@/lib/types";
import { ALL_BUILDS, canPlay, disobeys, gamesBeforeLeaving, levelOf, moodOf, streakWith, type Member, type NuzlockeRun } from "./logic";

export function BuildChip({ build }: { build: string }) {
  return <span className="rounded-sm border border-gold-lo/60 px-1.5 py-0.5 text-[11px] font-semibold text-gold">{build}</span>;
}

/** Obedience gauge: games in a row with this champion out of the limit. */
function Obedience({ run, member }: { run: NuzlockeRun; member: Member }) {
  const limit = run.rules.obedienceLimit;
  if (limit <= 0) return null;
  const streak = Math.min(limit, streakWith(run, member.uid));
  return (
    <span className="inline-flex items-center gap-1" title={`Obéissance : ${streak}/${limit} parties d'affilée`}>
      <span className="sr-only">
        Obéissance {streak} sur {limit}
      </span>
      {Array.from({ length: limit }, (_, i) => (
        <span key={i} aria-hidden="true" className={`h-1.5 w-1.5 rotate-45 ${i < streak ? (streak >= limit ? "bg-loss" : "bg-gold") : "bg-line"}`} />
      ))}
    </span>
  );
}

export function MemberStatus({ run, member }: { run: NuzlockeRun; member: Member }) {
  if (member.place !== "team") return null;
  if (disobeys(run, member.uid)) {
    return canPlay(run, member) ? (
      <span className="text-xs text-mute">Fatigué, mais c&apos;est ton dernier champion</span>
    ) : (
      <span className="text-xs font-semibold text-loss">Désobéit : joue un autre champion</span>
    );
  }
  if (moodOf(run, member) === "unhappy") {
    const left = gamesBeforeLeaving(run, member);
    return (
      <span className="text-xs font-semibold text-[#e8a33d]">
        Mécontent{left !== null ? ` · part dans ${left} partie${left > 1 ? "s" : ""}` : ""}
      </span>
    );
  }
  return null;
}

export function MemberCard({
  run,
  member,
  champion,
  version,
  onOpen,
  selectable,
  selected,
  onSelect,
}: {
  run: NuzlockeRun;
  member: Member;
  champion: Champion;
  version: string;
  onOpen?: () => void;
  selectable?: boolean;
  selected?: boolean;
  onSelect?: () => void;
}) {
  const playable = canPlay(run, member);
  const body = (
    <>
      <ChampionIcon champion={champion} version={version} size={56} dimmed={selectable && !playable} className="border border-line" />
      <span className="min-w-0 flex-1 text-left">
        <span className="flex items-baseline gap-2">
          <span className="truncate font-display text-base font-semibold text-gold-hi">{member.nickname}</span>
          <span className="shrink-0 text-xs text-mute">Nv. {levelOf(run, member.uid)}</span>
        </span>
        <span className="block truncate text-xs text-mute">{champion.name}</span>
        <span className="mt-1 flex flex-wrap items-center gap-2">
          {member.lane && <LaneIcon lane={member.lane} size={14} className="text-gold" labelled />}
          <BuildChip build={member.build} />
          <Obedience run={run} member={member} />
        </span>
        <MemberStatus run={run} member={member} />
      </span>
    </>
  );

  if (selectable) {
    return (
      <button
        type="button"
        role="radio"
        aria-checked={!!selected}
        disabled={!playable}
        onClick={onSelect}
        className={`flex w-full items-center gap-3 border p-2 transition-colors disabled:cursor-not-allowed ${
          selected ? "border-gold bg-gold/10" : "border-line bg-night hover:border-gold-lo"
        }`}
      >
        {body}
      </button>
    );
  }
  return (
    <button type="button" onClick={onOpen} className="flex w-full items-center gap-3 border border-line bg-night p-2 transition-colors hover:border-gold-lo">
      {body}
    </button>
  );
}

/** Nickname, build and lane of a champion, used when choosing the starter, after a capture and to edit a member. */
export function MemberForm({
  champion,
  initial,
  submitLabel,
  onSubmit,
}: {
  champion: Champion;
  initial: { nickname: string; build: string; lane: Lane | null };
  submitLabel: string;
  onSubmit: (value: { nickname: string; build: string; lane: Lane | null }) => void;
}) {
  const [nickname, setNickname] = useState(initial.nickname);
  const [build, setBuild] = useState(initial.build);
  const [lane, setLane] = useState<Lane | null>(initial.lane);
  const listId = `builds-${champion.key}`;
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ nickname: nickname.trim() || champion.name, build: build.trim() || "Libre", lane });
      }}
    >
      <label className="block">
        <span className="text-sm text-mute">Surnom</span>
        <input
          value={nickname}
          maxLength={24}
          onChange={(e) => setNickname(e.target.value)}
          className="mt-1 block min-h-11 w-full rounded-sm border border-line bg-night px-3 text-base text-ink focus:border-gold"
        />
      </label>
      <label className="block">
        <span className="text-sm text-mute">Build imposé (l&apos;archétype du joueur adverse)</span>
        <input
          value={build}
          list={listId}
          maxLength={32}
          onChange={(e) => setBuild(e.target.value)}
          className="mt-1 block min-h-11 w-full rounded-sm border border-line bg-night px-3 text-base text-ink focus:border-gold"
        />
        <datalist id={listId}>
          {ALL_BUILDS.map((b) => (
            <option key={b} value={b} />
          ))}
        </datalist>
      </label>
      <div className="space-y-1">
        <span className="block text-sm text-mute">Rôle</span>
        <Segmented<Lane>
          label="Rôle"
          value={lane ?? champion.lanes[0]}
          onChange={setLane}
          options={LANES.map((l) => ({ value: l, label: LANE_LABELS[l] }))}
        />
      </div>
      <Button type="submit" variant="primary" size="lg" className="w-full">
        {submitLabel}
      </Button>
    </form>
  );
}
