"use client";
/* eslint-disable @next/next/no-img-element -- Data Dragon CDN images */

import { Suspense, use, type ReactNode } from "react";
import { championSplash, DDRAGON, passiveIcon, spellIcon } from "@/lib/assets";
import { parseChampionDetail } from "@/lib/ddragon-parse";
import { LANE_LABELS, TAG_LABELS } from "@/lib/lanes";
import { stripTags } from "@/lib/text";
import type { Champion, ChampionDetail } from "@/lib/types";
import { Dialog } from "./Dialog";
import { LaneIcon } from "./LaneIcon";

const cache = new Map<string, Promise<ChampionDetail | null>>();

function loadDetail(version: string, id: string): Promise<ChampionDetail | null> {
  const key = `${version}/${id}`;
  let promise = cache.get(key);
  if (!promise) {
    promise = fetch(`${DDRAGON}/cdn/${version}/data/fr_FR/champion/${id}.json`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then(parseChampionDetail)
      .catch(() => {
        cache.delete(key);
        return null;
      });
    cache.set(key, promise);
  }
  return promise;
}

export function ChampionDetailDialog({
  champion,
  version,
  open,
  onClose,
  children,
}: {
  champion: Champion | null;
  version: string;
  open: boolean;
  onClose: () => void;
  children?: ReactNode;
}) {
  return (
    <Dialog open={open && !!champion} onClose={onClose} title={champion?.name ?? "Champion"} wide>
      {champion && (
        <article>
          <header className="relative aspect-[16/7] min-h-44 overflow-hidden bg-night">
            <img src={championSplash(champion.id)} alt="" className="absolute inset-0 h-full w-full object-cover object-top" />
            <div className="absolute inset-0 bg-gradient-to-t from-panel via-panel/40 to-transparent" />
            <div className="absolute right-5 bottom-4 left-5">
              <p className="eyebrow">{champion.tags.map((t) => TAG_LABELS[t]).join(" · ")}</p>
              <h2 className="text-3xl font-bold sm:text-4xl">{champion.name}</h2>
              <p className="text-mute first-letter:uppercase">{champion.title}</p>
            </div>
          </header>
          <div className="space-y-6 p-5">
            <div className="flex flex-wrap items-center gap-2">
              {champion.lanes.map((l) => (
                <span key={l} className="inline-flex items-center gap-1.5 rounded-sm border border-line px-2 py-1 text-sm">
                  <LaneIcon lane={l} size={16} className="text-gold" />
                  {LANE_LABELS[l]}
                </span>
              ))}
              {champion.lanesInferred && <span className="text-xs text-mute">Rôle estimé d&apos;après sa classe</span>}
            </div>
            <Suspense fallback={<p className="text-sm text-mute" role="status">Chargement de la fiche…</p>}>
              <DetailBody version={version} champion={champion} />
            </Suspense>
            {children && <div className="border-t border-line pt-4">{children}</div>}
          </div>
        </article>
      )}
    </Dialog>
  );
}

function Meter({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="flex justify-between text-xs text-mute">
        <span>{label}</span>
        <span className="tabular-nums">{value}/10</span>
      </div>
      <div className="mt-1 h-1.5 rounded-full bg-night">
        <div className="h-full rounded-full bg-gold" style={{ width: `${value * 10}%` }} />
      </div>
    </div>
  );
}

function DetailBody({ version, champion }: { version: string; champion: Champion }) {
  const detail = use(loadDetail(version, champion.id));
  const info = detail?.info ?? champion.info;
  return (
    <>
      {info.attack + info.magic + info.defense > 0 && (
        <div className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
          <Meter label="Attaque" value={info.attack} />
          <Meter label="Magie" value={info.magic} />
          <Meter label="Défense" value={info.defense} />
          <Meter label="Difficulté" value={info.difficulty} />
        </div>
      )}
      {!detail ? (
        <p className="text-sm text-mute">La fiche détaillée n&apos;a pas pu être chargée.</p>
      ) : (
        <>
          <ul className="space-y-3">
            <Ability icon={passiveIcon(version, detail.passive.image)} keyLabel="Passif" name={detail.passive.name} text={detail.passive.description} />
            {detail.spells.map((s, i) => (
              <Ability
                key={s.id}
                icon={spellIcon(version, s.image)}
                keyLabel={"QWER"[i]}
                name={s.name}
                text={s.description}
                cooldown={s.cooldown}
              />
            ))}
          </ul>
          {detail.allytips[0] && (
            <p className="rounded-sm border-l-2 border-gold bg-night px-4 py-3 text-sm text-mute">
              <span className="font-semibold text-gold">Conseil · </span>
              {stripTags(detail.allytips[0])}
            </p>
          )}
          <details className="text-sm text-mute">
            <summary className="cursor-pointer text-ink">Histoire</summary>
            <p className="mt-2 leading-relaxed">{stripTags(detail.lore)}</p>
          </details>
        </>
      )}
    </>
  );
}

function Ability({ icon, keyLabel, name, text, cooldown }: { icon: string; keyLabel: string; name: string; text: string; cooldown?: string }) {
  return (
    <li className="flex gap-3">
      <div className="relative shrink-0">
        <img src={icon} alt="" width={44} height={44} className="h-11 w-11 border border-line bg-night" />
        <span className="absolute -right-1.5 -bottom-1.5 rounded-sm bg-abyss px-1 text-[11px] font-bold text-gold">{keyLabel}</span>
      </div>
      <div className="min-w-0 text-sm">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-semibold text-ink">{name}</span>
          {cooldown && cooldown !== "0" && <span className="text-xs text-mute whitespace-nowrap">Récup. {cooldown} s</span>}
        </div>
        <p className="mt-0.5 leading-relaxed whitespace-pre-line text-mute">{stripTags(text)}</p>
      </div>
    </li>
  );
}
