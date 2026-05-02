// Deterministic hue per slug. FNV-1a 32-bit. Stays in [0, 360).
export function hueFromSlug(slug: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < slug.length; i += 1) {
    hash ^= slug.charCodeAt(i);
    // 32-bit FNV prime multiplication; keep result unsigned.
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash % 360;
}

export function nicheHue(slug: string, badgeHue: number | null | undefined): number {
  return badgeHue ?? hueFromSlug(slug);
}
