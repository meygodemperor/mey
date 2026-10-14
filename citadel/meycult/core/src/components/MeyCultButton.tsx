"use client";

import type { ReactNode } from "react";
import { getBrand } from "@meygod/core";
import "../../styles/button.css";

export type MeyCultButtonVariant = "accent" | "premium" | "ghost" | "danger";
export type MeyCultButtonSize = "xs" | "sm" | "md" | "lg";

export interface MeyCultButtonProps {
  children: ReactNode;
  variant?: MeyCultButtonVariant;
  size?: MeyCultButtonSize;
  className?: string;
  onClick?: () => void;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
}

/**
 * MeyCultButton — the cult-styled action button. Ported from the abyss
 * obelisk `CultButton`, renamed to the `Mey` law.
 */
export default function MeyCultButton({
  children,
  variant = "accent",
  size = "md",
  className = "",
  onClick,
  disabled,
  type = "button",
}: MeyCultButtonProps) {
  const v = getBrand("meycult");
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`meycult-button meycult-button--${variant} meycult-button--${size} ${className}`}
      style={{ ...v.cssVars }}
      data-brand="meycult"
    >
      {children}
    </button>
  );
}
