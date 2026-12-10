/* eslint-disable @next/next/no-img-element -- Data Dragon CDN images */
import Link from "next/link";
import { championLoading, championSplash } from "@/lib/assets";
import { MODES, SITE_NAME } from "@/lib/site";

// Champion art that fits each mode.
const MODE_ART: Record<string, string> = {
  nuzlocke: "Karthus",
  "ultimate-bravery": "Shaco",
  gauntlet: "Jax",
  defis: "Teemo",
  roulette: "TwistedFate",
};

export default function Home() {
  return (
    <>
      <section className="grid items-center gap-10 py-12 md:grid-cols-[1.1fr_1fr] md:py-20">
        <div>
          <p className="eyebrow">Pour League of Legends</p>
          <h1 className="mt-3 text-5xl font-bold sm:text-6xl">Joue autrement. Perds avec style.</h1>
          <p className="mt-5 max-w-xl text-lg text-mute">
            {SITE_NAME} te tire des champions, des builds et des défis au hasard, et tient le compte de tes runs. Cinq modes, zéro inscription :
            tout reste dans ton navigateur.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/nuzlocke"
              className="inline-flex min-h-14 items-center rounded-sm border border-gold bg-gradient-to-b from-[#1e2328] to-[#0a1428] px-7 font-semibold text-gold-hi shadow-[inset_0_0_12px_rgb(200_170_110/0.15)] hover:border-gold-hi"
            >
              Commencer un Nuzlocke
            </Link>
            <Link href="/ultimate-bravery" className="inline-flex min-h-14 items-center rounded-sm border border-line px-7 font-semibold text-ink hover:border-gold-lo">
              Tirer un build
            </Link>
          </div>
        </div>
        <div aria-hidden="true" className="relative mx-auto h-80 w-full max-w-md sm:h-96">
          {["Shaco", "TwistedFate", "Karthus"].map((id, i) => (
            <img
              key={id}
              src={championLoading(id)}
              alt=""
              className="gold-frame absolute top-1/2 left-1/2 h-72 w-40 object-cover shadow-2xl sm:h-80 sm:w-44"
              style={{
                transform: `translate(-50%, -50%) translateX(${(i - 1) * 110}px) rotate(${(i - 1) * 9}deg) translateY(${i === 1 ? -14 : 8}px)`,
                zIndex: i === 1 ? 2 : 1,
              }}
            />
          ))}
        </div>
      </section>

      <section aria-labelledby="modes-title" className="pb-8">
        <h2 id="modes-title" className="text-3xl font-bold">
          Les modes
        </h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {MODES.map((m, i) => (
            <li key={m.slug} className={i === 0 ? "sm:col-span-2 lg:col-span-1 lg:row-span-2" : ""}>
              <Link href={`/${m.slug}`} className="group gold-frame relative flex h-full min-h-56 flex-col justify-end overflow-hidden bg-panel p-5">
                <img
                  src={championSplash(MODE_ART[m.slug])}
                  alt=""
                  className="absolute inset-0 h-full w-full object-cover object-top opacity-60 transition duration-500 group-hover:scale-105 group-hover:opacity-80"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-abyss via-abyss/70 to-transparent" />
                <div className="relative">
                  <h3 className="text-2xl font-bold">{m.name}</h3>
                  <p className="mt-1 text-sm text-ink/80">{m.short}</p>
                  <p className="mt-3 hidden text-sm text-mute sm:block">{m.pitch}</p>
                  <span className="mt-3 inline-block text-sm font-semibold text-gold group-hover:text-gold-hi">Jouer →</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
