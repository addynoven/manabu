export const LOCAL_STROKES_URL = '/content/strokes.json';

interface StrokesBundle {
  items: { char: string; strokes: string[] }[];
}

let pending: Promise<Map<string, string[]>> | null = null;

export function indexStrokesBundle(bundle: StrokesBundle): Map<string, string[]> {
  return new Map(bundle.items.map((item) => [item.char, item.strokes]));
}

/** Loads the KanjiVG stroke paths shipped with the app; retries on the next call if the fetch failed. */
export function loadLocalStrokePaths(): Promise<Map<string, string[]>> {
  if (pending) return pending;
  pending = fetch(LOCAL_STROKES_URL)
    .then((res) => {
      if (!res.ok) throw new Error(`strokes bundle responded ${res.status}`);
      return res.json() as Promise<StrokesBundle>;
    })
    .then(indexStrokesBundle)
    .catch((err) => {
      pending = null;
      console.warn('[strokes] local bundle unavailable:', err);
      return new Map<string, string[]>();
    });
  return pending;
}
