// Deterministic color generation for profiles (A, B, C, ... Z, AA, AB, ...).
// Unlike hardcoding a fixed palette for A–E, this derives a hue for ANY
// profile letter so the app never breaks when a new profile (F, G, H...) appears.
//
// Hues are spread using the golden-angle (≈137.5°) so consecutive profiles
// never land on adjacent/similar hues, even though the sequence is deterministic.

const GOLDEN_ANGLE = 137.508;
const BASE_HUE = 205; // start near the prototype's original blue for profile A

function profileIndex(profile) {
  // 'A' -> 0, 'B' -> 1, ... 'Z' -> 25, 'AA' -> 26, ...
  let index = 0;
  for (const char of profile.toUpperCase()) {
    index = index * 26 + (char.charCodeAt(0) - 64); // 'A' = 1
  }
  return index - 1;
}

export function profileHue(profile) {
  if (!profile) return 0;
  const idx = profileIndex(profile);
  return Math.round((BASE_HUE + idx * GOLDEN_ANGLE) % 360);
}

export function profileColor(profile, { saturation = 55, lightness = null } = {}) {
  const hue = profileHue(profile);
  return `hsl(${hue}, ${saturation}%, ${lightness===null?'var(--profile-lightness)':`${lightness}%`})`;
}

export function profileColorSoft(profile, alpha = 0.15) {
  const hue = profileHue(profile);
  return `hsla(${hue}, 55%, 65%, ${alpha})`;
}

// Inline style helpers — used since Tailwind can't generate classes for
// infinite dynamic hues at build time.
export function profileBadgeStyle(profile) {
  return {
    color: profileColor(profile),
    background: profileColorSoft(profile, 0.15),
  };
}

export function profileBarStyle(profile) {
  return { background: profileColor(profile) };
}
