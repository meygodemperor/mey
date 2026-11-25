"use client";

import type { CSSProperties } from "react";
import { cn } from "../cn";
import { isMeyCoreElement, type MeyCoreElement, type MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import { MeyActionButton } from "./MeyActionButton";

/** Tri-state decision: yes, no, or undecided (null). */
export type MeyVerdictValue = "yes" | "no" | null;

export interface MeyVerdictProps {
  /** Element brand — ambient voice. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Element voicing the yes mark. Defaults to the ambient element. */
  yesElement?: MeyCoreElement;
  /** Element voicing the no mark. Defaults to the ambient element. */
  noElement?: MeyCoreElement;
  value: MeyVerdictValue;
  onChange: (value: MeyVerdictValue) => void;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
  /** Extra token overrides, applied after the element theme. */
  cssVars?: CSSProperties;
}

export interface MeyVerdictImplProps extends MeyVerdictProps {
  element: MeyElement;
}

/**
 * MeyVerdict — the undecided→decided toggle, rendered as universal action
 * buttons. Undecided shows both marks; deciding keeps only the chosen one;
 * pressing it again returns to undecided.
 */
export function MeyVerdict(props: MeyVerdictProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyVerdict");
  const Impl = resolveMeyComponent<MeyVerdictImplProps>(element, "MeyVerdict", MeyVerdictFallback);
  return <Impl {...props} element={element} />;
}

function MeyVerdictFallback({
  element,
  yesElement,
  noElement,
  value,
  onChange,
  disabled = false,
  className,
  style,
  cssVars,
}: MeyVerdictImplProps) {
  const theme = useMeyElementTheme(element);
  const ambient = isMeyCoreElement(element) ? element : "sun";
  const yesEl = yesElement ?? ambient;
  const noEl = noElement ?? ambient;
  const pick = (next: Exclude<MeyVerdictValue, null>) => {
    if (!disabled) onChange(value === next ? null : next);
  };
  return (
    <div
      role="group"
      aria-label="Undecided, no, or yes"
      className={cn("inline-flex items-center gap-1", className)}
      style={{ ...theme.vars, ...cssVars, ...style }}
      data-mey-verdict
      data-element={element}
      data-value={value ?? "undecided"}
    >
      {(value === null || value === "no") && (
        <MeyActionButton
          color={noEl}
          icon="x"
          label="No"
          aria-pressed={value === "no"}
          disabled={disabled}
          onClick={() => pick("no")}
        />
      )}
      {(value === null || value === "yes") && (
        <MeyActionButton
          color={yesEl}
          icon="check"
          label="Yes"
          aria-pressed={value === "yes"}
          disabled={disabled}
          onClick={() => pick("yes")}
        />
      )}
    </div>
  );
}
