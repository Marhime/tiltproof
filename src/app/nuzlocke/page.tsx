import type { Metadata } from "next";
import { ModeIntro } from "@/components/ModeIntro";
import { ClientOnly, LoadingPanel } from "@/components/ui";
import { getGameData } from "@/lib/ddragon";
import { modeBySlug } from "@/lib/site";
import { NuzlockeApp } from "@/modes/nuzlocke/NuzlockeApp";

const mode = modeBySlug("nuzlocke");
export const metadata: Metadata = { title: `${mode.name} LoL : capture tes champions`, description: mode.pitch, alternates: { canonical: `/${mode.slug}` } };

export default async function NuzlockePage() {
  const data = await getGameData();
  return (
    <>
      <ModeIntro
        mode={mode}
        steps={[
          "Choisis ton starter parmi trois propositions : il arrive avec un rôle et un build imposés.",
          "Joue avec les champions de ton équipe (six places, le reste attend au PC). Une défaite tue le champion joué.",
          "Rounds de capture : chaque partie de placement, puis tous les 100 LP. Gagne, note qui tu as tué, et la roue choisit ta capture parmi eux : plus de kills, plus de chances.",
          "Fais tourner l'équipe : un champion joué trop de fois d'affilée désobéit, un champion oublié sur le banc finit par partir.",
          "Champion banni ? Partie à vide, elle ne compte pas. La run s'arrête quand plus personne n'est debout.",
        ]}
      />
      <ClientOnly fallback={<LoadingPanel label="Chargement de tes runs…" />}>
        <NuzlockeApp data={data} />
      </ClientOnly>
    </>
  );
}
