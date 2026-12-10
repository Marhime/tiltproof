import type { Metadata } from "next";
import { ModeIntro } from "@/components/ModeIntro";
import { ClientOnly, LoadingPanel } from "@/components/ui";
import { getBraveryData } from "@/lib/ddragon";
import { modeBySlug } from "@/lib/site";
import { BraveryApp } from "@/modes/bravery/BraveryApp";

const mode = modeBySlug("ultimate-bravery");
export const metadata: Metadata = { title: `${mode.name} LoL`, description: mode.pitch, alternates: { canonical: `/${mode.slug}` } };

export default async function BraveryPage() {
  const data = await getBraveryData();
  return (
    <>
      <ModeIntro
        mode={mode}
        steps={[
          "Choisis un rôle ou laisse le hasard décider, puis tire ton build.",
          "Tu reçois un champion, deux sorts, six objets dans l'ordre, une page de runes et la compétence à monter en premier.",
          "Pas convaincu par une partie du tirage ? Retire-la seule, le reste ne bouge pas.",
          "Copie le lien pour montrer ton build à tes amis, puis note ta victoire ou ta défaite.",
        ]}
      />
      <ClientOnly fallback={<LoadingPanel />}>
        <BraveryApp data={data} />
      </ClientOnly>
    </>
  );
}
