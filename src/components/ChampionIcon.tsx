/* eslint-disable @next/next/no-img-element -- Data Dragon images are already optimized and served by Riot's CDN. */
import { championSquare } from "@/lib/assets";
import type { Champion } from "@/lib/types";

export function ChampionIcon({
  champion,
  version,
  size = 48,
  dimmed = false,
  className = "",
}: {
  champion: Pick<Champion, "id" | "name">;
  version: string;
  size?: number;
  dimmed?: boolean;
  className?: string;
}) {
  return (
    <img
      src={championSquare(version, champion.id)}
      alt={champion.name}
      title={champion.name}
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      className={`block shrink-0 bg-night object-cover ${dimmed ? "opacity-45 grayscale" : ""} ${className}`}
      style={{ width: size, height: size }}
    />
  );
}

export function GameImage({ src, alt, size = 40, className = "" }: { src: string; alt: string; size?: number; className?: string }) {
  return (
    <img
      src={src}
      alt={alt}
      title={alt}
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      className={`block shrink-0 bg-night object-cover ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
