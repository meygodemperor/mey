"use client";

import type { MeyCoreElement } from "../../elements";
import { MeyEyePickerFallback, type MeyEyePickerImplProps } from "../../eye/MeyEyePicker";
import "./avatar-controls.css";

/**
 * MeyAvatarEyePicker — sun's MeyEyePicker re-build. Same contract, comic
 * chrome: ink ring + hard offset shadow on the selected eye, dashed ink
 * ring off it, accent halo. Voice lives in `avatar-controls.css`; this
 * module is structure only (and pulls the sun sheet into the bundle).
 */
export function MeyAvatarEyePicker<E extends MeyCoreElement>(props: MeyEyePickerImplProps<E>) {
  return <MeyEyePickerFallback {...props} element="sun" />;
}
