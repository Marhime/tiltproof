import type { ModeInfo } from "@/lib/site";

/** Server-rendered title and rules for a mode page (readable without JavaScript and by search engines). */
export function ModeIntro({ mode, steps }: { mode: ModeInfo; steps: string[] }) {
  return (
    <section className="grid gap-6 pt-10 pb-8 md:grid-cols-[1.1fr_1fr] md:items-end">
      <div>
        <p className="eyebrow">Mode de jeu</p>
        <h1 className="mt-2 text-4xl font-bold sm:text-5xl">{mode.name}</h1>
        <p className="mt-3 max-w-xl text-lg text-mute">{mode.pitch}</p>
      </div>
      <details className="panel group px-5 py-4 md:open:pb-5">
        <summary className="cursor-pointer list-none text-sm font-semibold text-gold-hi marker:hidden">
          <span className="inline-flex items-center gap-2">
            Comment jouer
            <span aria-hidden="true" className="text-gold transition-transform group-open:rotate-90">›</span>
          </span>
        </summary>
        <ol className="mt-3 space-y-2 text-sm text-mute">
          {steps.map((s, i) => (
            <li key={i} className="flex gap-3">
              <span className="font-display font-semibold text-gold">{i + 1}</span>
              <span>{s}</span>
            </li>
          ))}
        </ol>
      </details>
    </section>
  );
}
