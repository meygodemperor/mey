/**
 * MeyEyePicker — pick eyes, not names. A wrapping row of living mini eyes
 * in uniform circles that toggle (multi) or select one (single, radio).
 * Generic over the eye union so a twelve-eye board and the full element set
 * both fit: `eyes` fixes `E`, and value/defaultValue/onValueChange follow.
 * The `element` prop is only the chrome voice for the rings; every eye
 * glows its own accent, never the ambient. Eyes render cropped so each
 * fills its circle; the button diameter fits the largest tight box in the
 * set. Falls back to MeyProvider.
 */
"use client";

import { useState, type CSSProperties, type HTMLAttributes } from "react";
import { cn } from "../cn";
import { elementMeta, type MeyCoreElement, type MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import { emblemSpec, EMBLEM_EYE_WIDTH } from "../emblems";
import { MeyEye } from "./MeyEye";
import "./mey-eye-picker.css";

export interface MeyEyePickerProps<E extends MeyCoreElement = MeyCoreElement>
  extends Omit<HTMLAttributes<HTMLSpanElement>, "children" | "defaultValue" | "onChange"> {
  /** Style voice for the selected ring. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Which eyes to offer, in order. Fixes the eye union. */
  eyes: E[];
  /** Controlled selection. Single mode holds at most one. */
  value?: E[];
  /** Uncontrolled initial selection. */
  defaultValue?: E[];
  /** Fires with the next selection. */
  onValueChange?: (next: E[]) => void;
  /** Single-select (radio) instead of multi-toggle. Default false. */
  single?: boolean;
  /** Eye width in px. Default 33. */
  size?: number;
  /** Accessible group name. */
  label?: string;
  /** Label overrides per eye (defaults to the element labels). */
  labels?: Partial<Record<E, string>>;
  /** Disable every eye. */
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
  /** Extra CSS custom properties, applied after the element theme. */
  cssVars?: CSSProperties;
}

export interface MeyEyePickerImplProps<E extends MeyCoreElement = MeyCoreElement>
  extends MeyEyePickerProps<E> {
  element: MeyElement;
}

export function MeyEyePicker<E extends MeyCoreElement = MeyCoreElement>(
  props: MeyEyePickerProps<E>,
) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyEyePicker");
  const Impl = resolveMeyComponent<MeyEyePickerImplProps<E>>(
    element,
    "MeyEyePicker",
    MeyEyePickerFallback,
  );
  return <Impl {...props} element={element} />;
}

export function MeyEyePickerFallback<E extends MeyCoreElement>({
  element,
  eyes,
  value,
  defaultValue = [],
  onValueChange,
  single = false,
  size = 33,
  label,
  labels,
  disabled = false,
  className,
  style,
  cssVars,
  ...rest
}: MeyEyePickerImplProps<E>) {
  const theme = useMeyElementTheme(element);
  const [internal, setInternal] = useState<E[]>(defaultValue);
  const resolved = value ?? internal;
  // Uniform circles: the diameter fits the largest cropped tight box in the
  // set (plus ring + shadow allowance), so every option is a true circle no
  // matter how tall or wide its surround runs.
  const diameter = pickerDiameter(eyes, size);

  function select(eye: E) {
    if (disabled) return;
    const next = single
      ? [eye]
      : resolved.includes(eye)
        ? resolved.filter((e) => e !== eye)
        : [...resolved, eye];
    if (value === undefined) setInternal(next);
    onValueChange?.(next);
  }

  return (
    <span
      {...rest}
      role={single ? "radiogroup" : "group"}
      aria-label={label}
      data-mey-eye-picker
      data-element={element}
      data-single={single}
      className={cn("mey-eye-picker", className)}
      style={{ ...theme.vars, ...cssVars, ...style }}
    >
      {eyes.map((eye) => {
        const selected = resolved.includes(eye);
        const name = labels?.[eye] ?? elementMeta(eye).label;
        return (
          <button
            key={eye}
            type="button"
            role={single ? "radio" : undefined}
            aria-checked={single ? selected : undefined}
            aria-pressed={single ? undefined : selected}
            aria-label={name}
            title={name}
            disabled={disabled}
            data-selected={selected}
            onClick={() => select(eye)}
            className="mey-eye-picker__eye"
            style={
              {
                width: diameter,
                height: diameter,
                "--eye-picker-accent": elementMeta(eye).accent,
              } as CSSProperties
            }
          >
            <span className="mey-eye-picker__frame" aria-hidden="true">
              <MeyEye element={eye} size={size} crop label={name} />
            </span>
          </button>
        );
      })}
    </span>
  );
}

/**
 * Circle diameter for the set: the largest cropped tight box at `size`,
 * plus ring + hard-shadow allowance. Cropped eyes keep a uniform eye-white
 * width, so one diameter fits every surround in the set.
 */
function pickerDiameter<E extends MeyCoreElement>(eyes: E[], size: number): number {
  let max = 0;
  for (const eye of eyes) {
    const [, , vbw, vbh] = emblemSpec(eye).tightViewBox.split(" ").map(Number);
    const w = (size * vbw) / EMBLEM_EYE_WIDTH;
    max = Math.max(max, w, (w * vbh) / vbw);
  }
  return Math.ceil(max) + 11;
}
