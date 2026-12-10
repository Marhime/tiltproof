/** Turns Riot's rich-text descriptions ("<magicDamage>…</magicDamage><br>") into plain text. */
export function stripTags(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/[ \t]+\n/g, "\n")
    .trim();
}

const dateFormat = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
export const formatDate = (timestamp: number) => dateFormat.format(new Date(timestamp));

export const formatPercent = (ratio: number) => `${Math.round(ratio * 100)} %`;

/** "1 victoire", "3 victoires". */
export const plural = (count: number, singular: string, pluralForm = `${singular}s`) =>
  `${count} ${count > 1 ? pluralForm : singular}`;
