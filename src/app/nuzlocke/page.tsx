import type { Metadata } from "next";
import { ModeIntro } from "@/components/ModeIntro";
import { ClientOnly, LoadingPanel } from "@/components/ui";
import { getGameData } from "@/lib/ddragon";
import { modeBySlug } from "@/lib/site";
import { NuzlockeApp } from "@/modes/nuzlocke/NuzlockeApp";

const mode = modeBySlug("nuzlocke");
export const metadata: Metadata = { title: `${mode.name} League of Legends`, description: mode.pitch, alternates: { canonical: `/${mode.slug}` } };

export default async function NuzlockePage() {
  const data = await getGameData();
  return (
    <>
      <ModeIntro
        mode={mode}
        steps={[
          "Choisis les rôles que tu joues et règle la difficulté : nombre de vies, rerolls, tirage par rôle.",
          "Tire un champion et joue ta prochaine partie avec lui.",
          "Victoire : il survit. Défaite : il perd une vie, et à zéro il rejoint le cimetière pour toute la run.",
          "La run se termine quand tous tes champions sont tombés. Exclus ceux que tu ne possèdes pas.",
        ]}
      />
      <ClientOnly fallback={<LoadingPanel label="Chargement de tes runs…" />}>
        <NuzlockeApp data={data} />
      </ClientOnly>
    </>
  );
}
