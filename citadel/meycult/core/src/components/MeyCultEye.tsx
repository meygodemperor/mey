"use client";

import { MeyEye, type MeyEyeProps } from "@meygod/core";

export type MeyCultEyeProps = Omit<MeyEyeProps, "brand">;

/**
 * MeyCultEye — the MeyCult hero eye. Thin preset over MeyEye
 * (`brand="cult"`); callers control every other prop.
 */
export default function MeyCultEye(props: MeyCultEyeProps) {
  return <MeyEye brand="cult" label="MeyCult watchful eye" {...props} />;
}
