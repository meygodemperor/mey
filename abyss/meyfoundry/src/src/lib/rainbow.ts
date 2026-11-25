import * as THREE from "three";
import { NEON_SPECTRUM } from "@/components/pla/PlaModel";

/**
 * Cosine-based rainbow color cycling.
 * Rotates hue at `speed` radians/second, producing a smooth spectrum sweep
 * using cosine-based HSL-to-RGB conversion for vibrant, perceptually balanced
 * rainbow colors.
 *
 * @param time  elapsed time in seconds
 * @param speed rotation speed in radians/second (default 0.5)
 * @returns THREE.Color cycling through the spectrum
 */
export function cosineRainbow(time: number, speed: number = 0.5): THREE.Color {
  const h = (time * speed) % (2 * Math.PI);
  const c = Math.cos;
  return new THREE.Color(
    0.5 + 0.5 * c(h),
    0.5 + 0.5 * c(h - (2 * Math.PI) / 3),
    0.5 + 0.5 * c(h - (4 * Math.PI) / 3)
  );
}

/**
 * Returns a CSS hex string from the cosine rainbow at the given time.
 * Useful for animating DOM/CSS properties that can't accept THREE.Color directly.
 */
export function cosineRainbowHex(time: number, speed: number = 0.5): string {
  return "#" + cosineRainbow(time, speed).getHexString();
}

/**
 * Returns a CSS rgb() string from the cosine rainbow.
 */
export function cosineRainbowRgb(time: number, speed: number = 0.5): string {
  const c = cosineRainbow(time, speed);
  return `rgb(${Math.round(c.r * 255)}, ${Math.round(c.g * 255)}, ${Math.round(c.b * 255)})`;
}

/**
 * Index into the NEON_SPECTRUM palette for discrete color selection.
 * Used as an alternative to continuous rainbow cycling.
 */
export function spectrumColor(index: number): string {
  return NEON_SPECTRUM[Math.abs(index) % NEON_SPECTRUM.length];
}

/**
 * Cosine-smoothed interpolation between two colors.
 */
export function lerpColor(
  t: number,
  colorA: THREE.Color,
  colorC: THREE.Color
): THREE.Color {
  const smooth = (1 - Math.cos(t * Math.PI)) / 2;
  return new THREE.Color().lerpColors(colorA, colorC, smooth);
}
