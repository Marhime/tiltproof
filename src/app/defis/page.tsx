import type { Metadata } from "next";
import { ModeIntro } from "@/components/ModeIntro";
import { ClientOnly, LoadingPanel } from "@/components/ui";
import { modeBySlug } from "@/lib/site";
import { ChallengesApp } from "@/modes/challenges/ChallengesApp";

const mode = modeBySlug("defis");
export const metadata: Metadata = { title: "Défis aléatoires et bingo LoL", description: mode.pitch, alternates: { canonical: `/${mode.slug}` } };

export default function ChallengesPage() {
  return (
    <>
      <ModeIntro
        mode={mode}
        steps={[
          "Choisis les catégories (build, jeu, fun, hardcore) et la difficulté maximale.",
          "Défis de la partie : tire jusqu'à trois défis compatibles et coche ceux que tu réussis.",
          "Carte bingo : remplis une grille au fil de plusieurs parties et vise une ligne complète.",
        ]}
      />
      <ClientOnly fallback={<LoadingPanel />}>
        <ChallengesApp />
      </ClientOnly>
    </>
  );
}
