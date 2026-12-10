import type { Metadata } from "next";
import { ModeIntro } from "@/components/ModeIntro";
import { ClientOnly, LoadingPanel } from "@/components/ui";
import { getGameData } from "@/lib/ddragon";
import { modeBySlug } from "@/lib/site";
import { GauntletApp } from "@/modes/gauntlet/GauntletApp";

const mode = modeBySlug("gauntlet");
export const metadata: Metadata = { title: `${mode.name} : tous les champions de LoL`, description: mode.pitch, alternates: { canonical: `/${mode.slug}` } };

export default async function GauntletPage() {
  const data = await getGameData();
  return (
    <>
      <ModeIntro
        mode={mode}
        steps={[
          "Choisis ta liste : une classe, un rôle ou tout le roster, dans un ordre aléatoire ou alphabétique.",
          "Joue une partie avec le champion en cours et note le résultat.",
          "En mode victoire obligatoire, tu restes sur le champion jusqu'à gagner avec lui.",
          "Termine la liste et compare ton nombre de parties et ton winrate.",
        ]}
      />
      <ClientOnly fallback={<LoadingPanel />}>
        <GauntletApp data={data} />
      </ClientOnly>
    </>
  );
}
