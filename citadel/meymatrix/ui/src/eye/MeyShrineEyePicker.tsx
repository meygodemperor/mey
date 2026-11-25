/**
 * MeyShrineEyePicker — the chosen eye enthroned, the rest behind a tap.
 *
 * A bare cropped `MeyEye` (no ring, no box) shows the current pick, exactly
 * like a view page sigil. A tilted "Change" tag rides the bottom rim at all
 * times — the permanent affordance. Hover and focus add the eye's own accent
 * glow. Clicking opens a sun comic-card popover with the axial carousel —
 * bare gliding eyes, no circles, no labels; picking swaps the enthroned
 * eye and closes. Single-select only. The `element` prop is the chrome
 * voice (card, tag); every eye still voices itself.
 */
"use client";

import { useEffect, useRef, useState, type CSSProperties, type HTMLAttributes } from "react";
import { cn } from "../cn";
import { elementMeta, type MeyCoreElement, type MeyElement } from "../elements";
import { emblemSpec, EMBLEM_EYE_WIDTH } from "../emblems";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import { MeyCard } from "../components/MeyCard";
import { MeyAxialCarousel } from "../carousel/MeyAxialCarousel";
import { MeyEye } from "./MeyEye";
import { MeyEyeTag } from "./MeyEyeTag";
import "./mey-shrine-eye-picker.css";

export interface MeyShrineEyePickerProps<E extends MeyCoreElement = MeyCoreElement>
  extends Omit<HTMLAttributes<HTMLSpanElement>, "children" | "defaultValue" | "onChange"> {
  /** Chrome voice for the card, tag and selected ring. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Which eyes to offer, in order. Fixes the eye union. */
  eyes: E[];
  /** The enthroned eye. */
  value: E;
  /** Fires with the newly enthroned eye. */
  onChange?: (next: E) => void;
  /** Enthroned eye width in px. Default 66. */
  size?: number;
  /** Accessible group name. */
  label?: string;
  /** Label overrides per eye (defaults to the element labels). */
  labels?: Partial<Record<E, string>>;
  /** Disable the trigger. */
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
  /** Extra CSS custom properties, applied after the element theme. */
  cssVars?: CSSProperties;
}

export interface MeyShrineEyePickerImplProps<E extends MeyCoreElement = MeyCoreElement>
  extends MeyShrineEyePickerProps<E> {
  element: MeyElement;
}

export function MeyShrineEyePicker<E extends MeyCoreElement = MeyCoreElement>(
  props: MeyShrineEyePickerProps<E>,
) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyShrineEyePicker");
  const Impl = resolveMeyComponent<MeyShrineEyePickerImplProps<E>>(
    element,
    "MeyShrineEyePicker",
    MeyShrineEyePickerFallback,
  );
  return <Impl {...props} element={element} />;
}

const SHRINE_TAG = "Change";

export function MeyShrineEyePickerFallback<E extends MeyCoreElement>({
  element,
  eyes,
  value,
  onChange,
  size = 66,
  label,
  labels,
  disabled = false,
  className,
  style,
  cssVars,
  ...rest
}: MeyShrineEyePickerImplProps<E>) {
  const theme = useMeyElementTheme(element);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLSpanElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const name = labels?.[value] ?? elementMeta(value).label;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open ]);

  function pick(eye: E) {
    // The popover stays open: the trigger eye swaps live and the panel
    // only closes on click-outside or Escape.
    onChange?.(eye);
  }

  // The trigger button needs a definite frame: the cropped eye sizes itself
  // with `min(px, 100%)`, which collapses against an indefinite button width
  // and paints nothing.
  const [, , vbw, vbh] = emblemSpec(value).tightViewBox.split(" ").map(Number);
  const frameWidth = (size * vbw) / EMBLEM_EYE_WIDTH;
  const frameHeight = (frameWidth * vbh) / vbw;

  // The carousel reports every glide step through onChange, so the commit
  // is debounced: only the eye the glide settles on gets enthroned.
  const [cursor, setCursor] = useState(() => Math.max(0, eyes.indexOf(value)));
  const commitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (open) setCursor(Math.max(0, eyes.indexOf(value)));
  }, [open, eyes, value]);

  useEffect(
    () => () => {
      if (commitTimer.current) clearTimeout(commitTimer.current);
    },
    [],
  );

  function scheduleCommit(eye: E) {
    if (commitTimer.current) clearTimeout(commitTimer.current);
    commitTimer.current = setTimeout(() => pick(eye), 260);
  }

  return (
    <span
      {...rest}
      ref={rootRef}
      data-mey-shrine-eye-picker
      data-element={element}
      data-open={open}
      className={cn("mey-shrine-eye-picker", className)}
      style={{ ...theme.vars, ...cssVars, ...style }}
    >
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${label ?? "Entry eye"}: ${name}. Activate to change.`}
        title={name}
        onClick={() => setOpen((v) => !v)}
        className="mey-shrine-eye-picker__trigger"
        style={
          {
            width: frameWidth,
            height: frameHeight,
            "--shrine-glow": elementMeta(value).accent,
          } as CSSProperties
        }
      >
        <MeyEye
          element={value}
          size={size}
          crop
          label={name}
          bottomTag={
            <MeyEyeTag element={element} size="sm">
              {SHRINE_TAG}
            </MeyEyeTag>
          }
        />
      </button>
      {open && (
        <span className="mey-shrine-eye-picker__popover">
          <MeyCard
            element={element}
            className="mey-shrine-eye-picker__card"
            style={{ padding: "0.75rem" }}
          >
            <MeyAxialCarousel
              origin={null}
              elements={[...eyes]}
              value={cursor}
              onChange={(i) => {
                setCursor(i);
                scheduleCommit(eyes[i]);
              }}
              label={label ?? "Entry eye"}
              style={{ height: "9rem" }}
            />
          </MeyCard>
        </span>
      )}
    </span>
  );
}
