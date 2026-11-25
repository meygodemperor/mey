"use client";

import type { AnchorHTMLAttributes, CSSProperties } from "react";
import { elementMeta, isMeyCoreElement } from "../../elements";
import { themeVarsFor, useMeyMode } from "../../brand/MeyMode";
import {
  meyActionInk,
  MEY_ACTION_DIAMETERS,
  MeyActionIconMark,
  type MeyActionButtonImplProps,
} from "../MeyActionButton";
import { cn } from "../../cn";
import "./mey-avatar-action-button.css";

/**
 * MeyAvatarActionButton — sun's MeyActionButton re-build, in MeyAvatar's
 * comic voice: ink ring plus hard offset shadow. Other elements keep the
 * generic plain circle.
 */
export function MeyAvatarActionButton({
  element = "sun",
  color,
  icon,
  label,
  text,
  href,
  size = "sm",
  type = "button",
  disabled,
  className,
  style,
  cssVars,
  onClick,
  ...rest
}: MeyActionButtonImplProps) {
  const { mode } = useMeyMode();
  const accent = elementMeta(color ?? (isMeyCoreElement(element) ? element : "sun")).accent;
  const cls = cn(
    "mey-action-button",
    "mey-action-button--comic",
    `mey-action-button--${size}`,
    text && "mey-action-button--pill",
    className,
  );
  const frame = {
    ...themeVarsFor(element, mode),
    ...cssVars,
    minWidth: MEY_ACTION_DIAMETERS[size],
    minHeight: MEY_ACTION_DIAMETERS[size],
    padding: text ? "0.45em 1em" : "0.45em 0.6em",
    backgroundColor: accent,
    color: meyActionInk(accent),
    ...style,
  } as CSSProperties;
  const content = text ? (
    <>
      <span
        className="mey-action-button__mark"
        style={{
          width: `calc(${MEY_ACTION_DIAMETERS[size]} * 0.55)`,
          height: `calc(${MEY_ACTION_DIAMETERS[size]} * 0.55)`,
        }}
        aria-hidden="true"
      >
        <MeyActionIconMark icon={icon} size="100%" />
      </span>
      <span className="mey-action-button__text">{text}</span>
    </>
  ) : (
    <MeyActionIconMark icon={icon} size="1.35em" />
  );
  if (href && !disabled) {
    return (
      <a
        href={href}
        aria-label={label}
        className={cls}
        style={frame}
        data-mey-action-button
        data-element={element}
        data-icon={icon}
        data-size={size}
        onClick={onClick as unknown as AnchorHTMLAttributes<HTMLAnchorElement>["onClick"]}
        {...(rest as unknown as AnchorHTMLAttributes<HTMLAnchorElement>)}
      >
        {content}
      </a>
    );
  }
  return (
    <button
      type={type}
      aria-label={label}
      className={cls}
      style={frame}
      disabled={disabled}
      data-mey-action-button
      data-element={element}
      data-icon={icon}
      data-size={size}
      onClick={onClick}
      {...rest}
    >
      {content}
    </button>
  );
}
