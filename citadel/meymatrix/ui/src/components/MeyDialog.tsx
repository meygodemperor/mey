"use client";

import {
  useEffect,
  useRef,
  type CSSProperties,
  type DialogHTMLAttributes,
  type ReactNode,
} from "react";
import { cn } from "../cn";
import type { MeyElement } from "../elements";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import "./mey-dialog.css";

export type MeyDialogSize = "sm" | "md" | "lg";

export interface MeyDialogProps
  extends Omit<DialogHTMLAttributes<HTMLDialogElement>, "children" | "open" | "title"> {
  /** Element brand — voices the frame. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Controlled visibility. */
  open: boolean;
  /** Fired on Escape, backdrop press, or programmatic close. */
  onClose: () => void;
  /** Accessible name (aria-label). */
  label: string;
  /** Width preset. Default "md". */
  size?: MeyDialogSize;
  /** Extra token overrides, applied after the element theme. */
  cssVars?: CSSProperties;
  children: ReactNode;
}

export interface MeyDialogImplProps extends MeyDialogProps {
  element: MeyElement;
  size: MeyDialogSize;
}

/**
 * MeyDialog — the theme-aware dialog box on the native `<dialog>` element.
 *
 * Centered card, dimmed backdrop, Escape and backdrop-press both route to
 * `onClose`. Unselectable chrome (labels are not text to copy); keep editable
 * fields selectable inside `children` with `select-text`.
 */
export function MeyDialog(props: MeyDialogProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyDialog");
  const Impl = resolveMeyComponent<MeyDialogImplProps>(element, "MeyDialog", MeyDialogFallback);
  return <Impl {...props} element={element} size={props.size ?? "md"} />;
}

function MeyDialogFallback({
  element,
  size,
  open,
  onClose,
  label,
  className,
  style,
  cssVars,
  children,
  onClick,
  ...rest
}: MeyDialogImplProps) {
  const theme = useMeyElementTheme(element);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open ]);

  return (
    <dialog
      {...rest}
      ref={dialogRef}
      aria-label={label}
      className={cn("mey-dialog", `mey-dialog--${size}`, className)}
      style={{ ...theme.vars, ...cssVars, ...style }}
      data-mey-dialog
      data-element={element}
      data-size={size}
      onClose={onClose}
      onClick={(e) => {
        onClick?.(e);
        if (e.target === dialogRef.current) dialogRef.current?.close();
      }}
    >
      {children}
    </dialog>
  );
}
