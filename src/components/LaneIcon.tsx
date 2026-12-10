import { LANE_LABELS } from "@/lib/lanes";
import type { Lane } from "@/lib/types";

// Simple lane glyphs drawn for this site (map corner for top/bot, diagonal for mid).
const PATHS: Record<Lane, React.ReactNode> = {
  TOP: (
    <>
      <path d="M4 4h13l-4 4H8v5l-4 4Z" fill="currentColor" />
      <rect x="10" y="10" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1.5" opacity=".45" />
    </>
  ),
  JUNGLE: <path d="M12 3c-1 4-5 5-5 10a5 5 0 0 0 10 0c0-5-4-6-5-10Zm0 8c1 2 2 2.5 2 4a2 2 0 0 1-4 0c0-1.5 1-2 2-4Z" fill="currentColor" />,
  MIDDLE: (
    <>
      <path d="M17 4h3v3L7 20H4v-3Z" fill="currentColor" />
      <path d="M4 4h6l-6 6Zm16 16h-6l6-6Z" fill="currentColor" opacity=".45" />
    </>
  ),
  BOTTOM: (
    <>
      <path d="M20 20H7l4-4h5v-5l4-4Z" fill="currentColor" />
      <rect x="4" y="4" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1.5" opacity=".45" />
    </>
  ),
  SUPPORT: <path d="M12 6c2.5 0 4 1 5.5 2.5L22 7l-3.5 5H14l2 8h-8l2-8H5.5L2 7l4.5 1.5C8 7 9.5 6 12 6Z" fill="currentColor" />,
};

/** Decorative by default; pass `labelled` when the icon stands alone without the lane name next to it. */
export function LaneIcon({ lane, size = 20, className = "", labelled = false }: { lane: Lane; size?: number; className?: string; labelled?: boolean }) {
  const a11y = labelled ? { role: "img", "aria-label": LANE_LABELS[lane] } : { "aria-hidden": true };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} {...a11y}>
      {labelled && <title>{LANE_LABELS[lane]}</title>}
      {PATHS[lane]}
    </svg>
  );
}
