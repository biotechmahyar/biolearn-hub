/**
 * Raster art for GENOVA LAB equipment.
 * Each file in `src/assets/genova-lab` is a realistic 3D render of one piece
 * of lab gear (transparent WebP, square canvas with padding). Sprites load
 * once and are shared by the isometric canvas and the UI thumbnails.
 */
const files = import.meta.glob("../../assets/genova-lab/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

const urls: Record<string, string> = {};
for (const [path, url] of Object.entries(files)) {
  const name = path.split("/").pop()!.replace(/\.webp$/, "");
  urls[name] = url;
}
// The beaker item uses draw id "beaker" while its art file is beaker_250.
if (urls.beaker_250) urls.beaker = urls.beaker_250;

const cache = new Map<string, HTMLImageElement>();
let started = false;

function ensureLoaded() {
  if (started || typeof window === "undefined") return;
  started = true;
  for (const [name, url] of Object.entries(urls)) {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    cache.set(name, img);
  }
}

/** URL of the sprite for a `draw` id, or undefined when there is no raster art. */
export function spriteUrl(draw: string): string | undefined {
  ensureLoaded();
  return urls[draw];
}

/** Ready-to-draw sprite image, or null while it is still loading. */
export function spriteImage(draw: string): HTMLImageElement | null {
  ensureLoaded();
  const img = cache.get(draw);
  return img && img.complete && img.naturalWidth > 0 ? img : null;
}

/** Start fetching every sprite early (call once when the game mounts). */
export function preloadSprites() {
  ensureLoaded();
}
