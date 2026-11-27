import type { Media } from "../db/schema";
import type { MediaView } from "../shared/contract";

/** Строка media → то, что уходит фронтендам: адреса webp-вариантов, подложка, размеры. */
export function toMediaView(m: Media, base: string): MediaView {
  const largest = m.variants.filter((w) => w <= 1600).at(-1) ?? m.variants[0];
  return {
    id: m.id,
    w: m.width,
    h: m.height,
    blur: m.blur,
    tone: m.tone,
    src: `${base}/${m.key}/${largest}.webp`,
    srcSet: m.variants.map((w) => `${base}/${m.key}/${w}.webp ${w}w`).join(", "),
    alt: m.alt,
  };
}
