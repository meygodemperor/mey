"use client";

import { MeyDatePickerImpl, type MeyDatePickerImplProps } from "../MeyDatePicker";
import "./avatar-controls.css";

/**
 * MeyAvatarDatePicker — sun's MeyDatePicker skin. Same behavior, comic
 * chrome (ink frame, hard shadow) via the shared sun control sheet; this
 * module is structure only (and pulls the sun sheet into the bundle).
 */
export function MeyAvatarDatePicker(props: MeyDatePickerImplProps) {
  return <MeyDatePickerImpl {...props} element="sun" />;
}
