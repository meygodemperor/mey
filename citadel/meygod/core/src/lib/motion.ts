/** Motion policy shared by the theme engine and the MeyEye system. */

export type MeyMotion = "auto" | "full" | "calm" | "off";

/** Map the app motion policy to a MeyEye motion value. */
export function toEyeMotion(motion: MeyMotion): "auto" | "full" | "off" {
  return motion === "calm" ? "off" : motion;
}

/** Whether animation is allowed under the current policy. */
export function motionAllowed(motion: MeyMotion): boolean {
  if (motion === "off" || motion === "calm") return false;
  if (typeof window !== "undefined" && motion === "auto") {
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  return true;
}
