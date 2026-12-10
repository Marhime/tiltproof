"use client";

import { useSyncExternalStore, type ButtonHTMLAttributes, type ReactNode } from "react";

type Variant = "primary" | "ghost" | "win" | "loss" | "subtle";

const VARIANTS: Record<Variant, string> = {
  primary:
    "border-gold bg-gradient-to-b from-[#1e2328] to-[#0a1428] text-gold-hi hover:from-[#2a2f35] hover:border-gold-hi shadow-[inset_0_0_12px_rgb(200_170_110/0.15)]",
  ghost: "border-line bg-panel/60 text-ink hover:border-gold-lo hover:text-gold-hi",
  win: "border-win/70 bg-win/10 text-win hover:bg-win/20",
  loss: "border-loss/70 bg-loss/10 text-loss hover:bg-loss/20",
  subtle: "border-transparent bg-transparent text-mute hover:text-ink",
};

export function Button({
  variant = "ghost",
  size = "md",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "sm" | "md" | "lg" }) {
  const sizes = { sm: "min-h-9 px-3 text-sm", md: "min-h-11 px-4 text-sm", lg: "min-h-14 px-7 text-base tracking-wide" };
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 rounded-sm border font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${sizes[size]} ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}

export function Segmented<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (value: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap rounded-sm border border-line bg-night p-0.5">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={`min-h-9 rounded-sm px-3 text-sm transition-colors ${
            o.value === value ? "bg-panel-hi text-gold-hi shadow-[inset_0_0_0_1px_rgb(200_170_110/0.5)]" : "text-mute hover:text-ink"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 py-1">
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span
        aria-hidden="true"
        className="relative mt-0.5 h-6 w-11 shrink-0 rounded-full border border-line bg-night transition-colors peer-checked:border-gold peer-checked:bg-gold/20 peer-focus-visible:outline-2 peer-focus-visible:outline-gold after:absolute after:top-0.5 after:left-0.5 after:h-4.5 after:w-4.5 after:rounded-full after:bg-mute after:transition-transform peer-checked:after:translate-x-5 peer-checked:after:bg-gold"
      />
      <span className="text-sm">
        <span className="text-ink">{label}</span>
        {hint && <span className="block text-mute">{hint}</span>}
      </span>
    </label>
  );
}

export function Stepper({
  label,
  value,
  min,
  max,
  onChange,
  format = String,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-1">
      <span className="text-sm text-ink">{label}</span>
      <div className="flex items-center gap-1">
        <Button size="sm" aria-label={`${label} : moins`} disabled={value <= min} onClick={() => onChange(value - 1)}>
          −
        </Button>
        <output className="min-w-16 text-center font-semibold tabular-nums text-gold-hi">{format(value)}</output>
        <Button size="sm" aria-label={`${label} : plus`} disabled={value >= max} onClick={() => onChange(value + 1)}>
          +
        </Button>
      </div>
    </div>
  );
}

export function StatTile({ label, value, tone }: { label: string; value: ReactNode; tone?: "win" | "loss" }) {
  const color = tone === "win" ? "text-win" : tone === "loss" ? "text-loss" : "text-gold-hi";
  return (
    <div className="panel px-4 py-3">
      <div className="text-xs text-mute">{label}</div>
      <div className={`mt-1 font-display text-2xl font-semibold tabular-nums ${color}`}>{value}</div>
    </div>
  );
}

const noopSubscribe = () => () => {};

/** Renders children only in the browser: the modes read their saved state from localStorage. */
export function ClientOnly({ children, fallback = null }: { children: ReactNode; fallback?: ReactNode }) {
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  return mounted ? children : fallback;
}

export function LoadingPanel({ label = "Chargement…" }: { label?: string }) {
  return (
    <div className="panel flex min-h-64 items-center justify-center text-sm text-mute" role="status">
      {label}
    </div>
  );
}
