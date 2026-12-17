import { CONFIG } from "../config.js";
import { Storage } from "../storage/profile.js";

const preference = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");
export const reducedMotion = () => preference?.matches ?? false;
const presets = CONFIG.graphics.presets;
const calm = Object.fromEntries(Object.entries(presets).map(([key,value])=>[
  key, {...value, particles:false, motionBlur:false, dustMotes:false}
]));

export function getPreset() {
  const set = reducedMotion() ? calm : presets;
  return set[Storage.get().quality] || set.high;
}
