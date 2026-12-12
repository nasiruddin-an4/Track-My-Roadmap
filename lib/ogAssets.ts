import "server-only";

/* What the share-image routes (Road Card, page OG images) need to draw: the site's font and pictures as data URLs. */

export type OgFont = { name: string; data: ArrayBuffer; weight: 400 | 600 | 700; style: "normal" };
let fontsOnce: Promise<OgFont[]> | null = null;

/** The site's font (Outfit) as TTF for the image renderer; falls back to the built-in font if Google Fonts can't be reached. */
export function outfit(): Promise<OgFont[]> {
  fontsOnce ??= (async () => {
    // without a browser User-Agent, Google Fonts answers with TTF files (the renderer can't read WOFF2)
    const css = await (await fetch("https://fonts.googleapis.com/css2?family=Outfit:wght@400;600;700", { signal: AbortSignal.timeout(4000) })).text();
    const faces = [...css.matchAll(/font-weight:\s*(\d+);[^}]*?src:\s*url\((https:[^)]+)\)/g)];
    return Promise.all(faces.map(async ([, w, url]) => ({
      name: "Outfit", weight: Number(w) as OgFont["weight"], style: "normal" as const,
      data: await (await fetch(url, { signal: AbortSignal.timeout(4000) })).arrayBuffer(),
    })));
  })().catch(() => { fontsOnce = null; return []; });
  return fontsOnce;
}

/** A picture as a data URL, or null if it can't be fetched. */
export async function dataUrl(url: string): Promise<string | null> {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (!r.ok) return null;
    return `data:${r.headers.get("content-type") ?? "image/png"};base64,${Buffer.from(await r.arrayBuffer()).toString("base64")}`;
  } catch {
    return null;
  }
}
