"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { championSquare } from "@/lib/assets";
import type { Champion } from "@/lib/types";
import type { CaptureCandidate } from "./logic";

const SIZE = 300;
const R = SIZE / 2;
const SPIN_MS = 4200;

function slicePath(start: number, end: number) {
  const a0 = ((start - 90) * Math.PI) / 180;
  const a1 = ((end - 90) * Math.PI) / 180;
  const large = end - start > 180 ? 1 : 0;
  if (end - start >= 359.99) return `M ${R} 0 A ${R} ${R} 0 1 1 ${R - 0.01} 0 Z`;
  return `M ${R} ${R} L ${R + R * Math.cos(a0)} ${R + R * Math.sin(a0)} A ${R} ${R} 0 ${large} 1 ${R + R * Math.cos(a1)} ${R + R * Math.sin(a1)} Z`;
}

/**
 * The capture wheel: slices sized by each candidate's weight. The winner is drawn
 * beforehand (`result`); the wheel only animates to land on it.
 */
export function CaptureWheel({
  candidates,
  champions,
  version,
  result,
  jitter,
  onDone,
}: {
  candidates: CaptureCandidate[];
  champions: Map<number, Champion>;
  version: string;
  result: number;
  /** Where to stop inside the winning slice, from -0.5 to 0.5 (drawn by the caller). */
  jitter: number;
  onDone: () => void;
}) {
  const total = candidates.reduce((s, c) => s + c.weight, 0);
  const slices = useMemo(() => {
    const spans = candidates.map((c) => (c.weight / total) * 360);
    return candidates.map((c, i) => {
      const start = spans.slice(0, i).reduce((a, b) => a + b, 0);
      return { ...c, start, end: start + spans[i], mid: start + spans[i] / 2 };
    });
  }, [candidates, total]);

  const target = slices.find((s) => s.championKey === result) ?? slices[0];
  const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Land inside the winning slice, under the pointer at the top.
  const finalRotation = 360 * 6 - (target.mid + jitter * 0.6 * (target.end - target.start));
  const [rotation, setRotation] = useState(0);
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const start = requestAnimationFrame(() => setRotation(finalRotation));
    const done = setTimeout(() => doneRef.current(), reduced ? 50 : SPIN_MS + 200);
    return () => {
      cancelAnimationFrame(start);
      clearTimeout(done);
    };
  }, [finalRotation, reduced]);

  return (
    <div className="relative mx-auto w-full max-w-[300px]" role="img" aria-label="Roue de capture en train de tourner">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="block w-full drop-shadow-[0_0_24px_rgb(200_170_110/0.25)]">
        <g
          style={{
            transform: `rotate(${rotation}deg)`,
            transformOrigin: "50% 50%",
            transition: reduced ? "none" : `transform ${SPIN_MS}ms cubic-bezier(0.12, 0.7, 0.1, 1)`,
          }}
        >
          {slices.map((s, i) => {
            const champ = champions.get(s.championKey);
            const rad = ((s.mid - 90) * Math.PI) / 180;
            const dist = slices.length === 1 ? 0 : R * 0.62;
            const x = R + dist * Math.cos(rad);
            const y = R + dist * Math.sin(rad);
            const icon = Math.min(56, Math.max(30, ((s.end - s.start) / 360) * 220));
            return (
              <g key={s.championKey}>
                <path d={slicePath(s.start, s.end)} fill={i % 2 ? "#0f1d36" : "#1b2a3d"} stroke="#785a28" strokeWidth="1.5" />
                {champ && (
                  <image
                    href={championSquare(version, champ.id)}
                    x={x - icon / 2}
                    y={y - icon / 2}
                    width={icon}
                    height={icon}
                    style={{ transform: `rotate(${s.mid}deg)`, transformOrigin: `${x}px ${y}px` }}
                  />
                )}
              </g>
            );
          })}
        </g>
        <circle cx={R} cy={R} r={14} fill="#010a13" stroke="#c8aa6e" strokeWidth="2" />
      </svg>
      <svg viewBox="0 0 24 20" className="absolute -top-2 left-1/2 w-6 -translate-x-1/2" aria-hidden="true">
        <path d="M12 20 2 2h20Z" fill="#f0e6d2" stroke="#785a28" strokeWidth="1.5" />
      </svg>
    </div>
  );
}
