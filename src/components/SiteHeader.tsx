"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MODES, SITE_NAME } from "@/lib/site";

export function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-abyss/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2 py-3" aria-label={`${SITE_NAME}, accueil`}>
          <Logo />
          <span className="font-display text-lg font-bold tracking-wide text-gold-hi">{SITE_NAME}</span>
        </Link>
        <nav aria-label="Modes de jeu" className="-mr-4 flex min-w-0 flex-1 overflow-x-auto sm:mr-0">
          <ul className="flex gap-1 whitespace-nowrap">
            {MODES.map((m) => {
              const active = pathname === `/${m.slug}`;
              return (
                <li key={m.slug}>
                  <Link
                    href={`/${m.slug}`}
                    aria-current={active ? "page" : undefined}
                    className={`relative block px-3 py-4 text-sm transition-colors ${
                      active ? "text-gold-hi" : "text-mute hover:text-ink"
                    }`}
                  >
                    {m.name}
                    {active && <span className="absolute inset-x-3 bottom-0 h-0.5 bg-gold" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </header>
  );
}

function Logo() {
  return (
    <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
      <path d="M16 2 29 9.5v13L16 30 3 22.5v-13Z" fill="none" stroke="#c8aa6e" strokeWidth="1.6" />
      <path d="M16 8 23 12v8l-7 4-7-4v-8Z" fill="#c8aa6e" opacity=".22" />
      <path d="M12.5 13.5h7M16 13.5v7" stroke="#f0e6d2" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
