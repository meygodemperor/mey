/** Motion policy for ambient stages — shared by the element backgrounds. */

export function reducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** `auto` follows the OS preference; `full` always animates; `calm`/`off`
 * freeze the stage in place (layers stay visible, keyframes stop). */
export function motionOn(motion: string): boolean {
  if (motion === "off" || motion === "calm") return false;
  if (motion === "auto") return !reducedMotion();
  return true;
}
