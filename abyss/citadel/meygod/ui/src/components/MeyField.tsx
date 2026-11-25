"use client";

import {
  createContext,
  useContext,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { cn } from "../cn";
import type { MeyBaseProps, MeySize } from "../types";

/** Error shape accepted from Standard Schema validators or plain strings. */
export type MeyFieldError = string | string[] | { message?: string } | null | undefined;

function errorText(error: MeyFieldError): string | undefined {
  if (!error) return undefined;
  if (typeof error === "string") return error;
  if (Array.isArray(error)) return error.filter(Boolean).join(", ");
  return error.message;
}

interface FieldCtx {
  id: string;
  describedBy?: string;
  invalid: boolean;
  required?: boolean;
}

const Ctx = createContext<FieldCtx | null>(null);
const useField = () => useContext(Ctx);

export interface MeyFieldProps extends MeyBaseProps {
  label?: ReactNode;
  /** Helper text below the control (hidden when an error is shown). */
  description?: ReactNode;
  error?: MeyFieldError;
  required?: boolean;
  /** Explicit control id; auto-generated when omitted. */
  htmlFor?: string;
  children: ReactNode;
}

/**
 * MeyField — a11y wiring for a single control.
 *
 * Generates the control `id`, `aria-describedby`, and `aria-invalid`, and
 * renders label + description + error. Ships **no** form-state library; pair it
 * with any resolver (Standard Schema, TanStack Form, RHF) via the `error` prop.
 */
export function MeyField({
  brand,
  label,
  description,
  error,
  required,
  htmlFor,
  cssVars,
  className,
  style,
  children,
}: MeyFieldProps) {
  const auto = useId();
  const id = htmlFor ?? `mey-field-${auto}`;
  const descId = `${id}-desc`;
  const errId = `${id}-err`;
  const text = errorText(error);
  const invalid = Boolean(text);
  const describedBy = [description && !invalid ? descId : null, invalid ? errId : null]
    .filter(Boolean)
    .join(" ") || undefined;

  return (
    <Ctx.Provider value={{ id, describedBy, invalid, required }}>
      <div
        data-mey-field
        data-mey-brand={brand ?? undefined}
        data-invalid={invalid || undefined}
        className={cn("flex flex-col gap-1.5", className)}
        style={{ ...cssVars, ...style }}
      >
        {label && (
          <label htmlFor={id} className="text-xs font-heading uppercase tracking-wider text-text-muted">
            {label}
            {required && <span aria-hidden className="text-danger"> *</span>}
          </label>
        )}
        {children}
        {description && !invalid && (
          <p id={descId} className="text-xs text-text-muted/80">
            {description}
          </p>
        )}
        {invalid && (
          <p id={errId} role="alert" className="text-xs text-danger">
            {text}
          </p>
        )}
      </div>
    </Ctx.Provider>
  );
}

const CONTROL =
  "mey-control w-full rounded-md border border-line bg-surface/60 px-3 py-2 text-sm text-text placeholder:text-text-muted/60 transition-colors focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-danger";

const CONTROL_SIZE: Record<MeySize, string> = {
  sm: "py-1.5 text-xs",
  md: "py-2 text-sm",
  lg: "py-3 text-base",
};

function controlA11y(ctx: FieldCtx | null) {
  if (!ctx) return {};
  return {
    id: ctx.id,
    "aria-describedby": ctx.describedBy,
    "aria-invalid": ctx.invalid || undefined,
    required: ctx.required,
  };
}

export interface MeyInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "size">,
    MeyBaseProps {
  size?: MeySize;
}

/** MeyInput — text input, auto-wired inside `MeyField`. */
export function MeyInput({ brand, size = "md", cssVars, className, style, ...props }: MeyInputProps) {
  const ctx = useField();
  return (
    <input
      {...controlA11y(ctx)}
      data-mey-input
      data-mey-brand={brand ?? undefined}
      className={cn(CONTROL, CONTROL_SIZE[size], className)}
      style={{ ...cssVars, ...style }}
      {...props}
    />
  );
}

export interface MeyTextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement>, MeyBaseProps {
  size?: MeySize;
}

/** MeyTextarea — multiline input, auto-wired inside `MeyField`. */
export function MeyTextarea({ brand, size = "md", cssVars, className, style, ...props }: MeyTextareaProps) {
  const ctx = useField();
  return (
    <textarea
      {...controlA11y(ctx)}
      data-mey-textarea
      data-mey-brand={brand ?? undefined}
      className={cn(CONTROL, CONTROL_SIZE[size], "min-h-24 resize-y", className)}
      style={{ ...cssVars, ...style }}
      {...props}
    />
  );
}

export interface MeySelectProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "size">,
    MeyBaseProps {
  size?: MeySize;
}

/** MeySelect — native select, auto-wired inside `MeyField`. */
export function MeySelect({ brand, size = "md", cssVars, className, style, children, ...props }: MeySelectProps) {
  const ctx = useField();
  return (
    <select
      {...controlA11y(ctx)}
      data-mey-select
      data-mey-brand={brand ?? undefined}
      className={cn(CONTROL, CONTROL_SIZE[size], "appearance-none pr-8", className)}
      style={{ ...cssVars, ...style }}
      {...props}
    >
      {children}
    </select>
  );
}
