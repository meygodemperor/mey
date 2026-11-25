"use client";

import { MeyCalendarPickerImpl, type MeyCalendarPickerImplProps } from "../MeyCalendarPicker";
import "./avatar-controls.css";

/**
 * MeyAvatarCalendarPicker — sun's MeyCalendarPicker skin. Same month math,
 * comic chrome (ink frame, hard shadow, accent day) via the shared sun
 * control sheet; this module is structure only (and pulls the sheet in).
 */
export function MeyAvatarCalendarPicker(props: MeyCalendarPickerImplProps) {
  return <MeyCalendarPickerImpl {...props} element="sun" />;
}
