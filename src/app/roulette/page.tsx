import type { Metadata } from "next";
import { ModeIntro } from "@/components/ModeIntro";
import { ClientOnly, LoadingPanel } from "@/components/ui";
import { getGameData } from "@/lib/ddragon";
import { modeBySlug } from "@/lib/site";
import { RouletteApp } from "@/modes/roulette/RouletteApp";

const mode = modeBySlug("roulette");
export const metadata: Metadata = { title: "Roulette de champions entre amis", description: mode.pitch, alternates: { canonical: `/${mode.slug}` } };

export default async function RoulettePage() {
  const data = await getGameData();
  return (
    <>
      <ModeIntro
        mode={mode}
        steps={[
          "Entre le nom des joueurs, jusqu'à cinq.",
          "Tire un rôle et un champion pour chacun, ou seulement l'un des deux. Pas de doublons.",
          "Option compo à thème : tous les champions de la même classe.",
          "Relance un joueur s'il ne possède pas son champion, puis partage le lien à la team.",
        ]}
      />
      <ClientOnly fallback={<LoadingPanel />}>
        <RouletteApp data={data} />
      </ClientOnly>
    </>
  );
}
