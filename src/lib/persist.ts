// Every mode keeps its state in localStorage under one prefix. Phase 2 (accounts)
// will sync these same snapshots to Supabase, so they stay plain JSON.
export const STORAGE_PREFIX = "tiltproof:";
export const storageKey = (mode: string) => `${STORAGE_PREFIX}${mode}`;

/** Triggers a JSON file download of `data`. */
export function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export async function readJsonFile(file: File): Promise<unknown> {
  return JSON.parse(await file.text());
}
