import type { MeyEmblem } from "../../brands";
import type { MeyEyeBrand } from "../../eye";

/** Enterprise → the sigil geometry its teasers default to. */
const EYE_OF: Record<string, MeyEyeBrand> = {
  meygod: "god",
  vanguard: "vanguard",
  meycult: "cult",
  meyfoundry: "foundry",
};

/**
 * Resolve the eye geometry for a teaser: an explicit `eyeBrand` always wins,
 * otherwise the enterprise's own sigil (unknown future brands fall back to
 * the house default, "god").
 */
export function teaserEyeBrand(
  brand: MeyEmblem | undefined,
  explicit?: MeyEyeBrand
): MeyEyeBrand {
  return explicit ?? (brand ? (EYE_OF[brand] ?? "god") : "god");
}
