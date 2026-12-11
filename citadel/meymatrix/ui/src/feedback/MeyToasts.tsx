"use client";

import { useEffect, type CSSProperties } from "react";
import { MeyIcon, type MeyIconName } from "../icons/MeyIcon";
import "./mey-toast.css";

export type MeyToastTone = "info" | "success" | "warning" | "error";

export interface MeyToastItem {
  id: string;
  title?: string;
  message: string;
  tone?: MeyToastTone;
}

const TONE_ICONS: Record<MeyToastTone, MeyIconName> = {
  info: "bell",
  success: "check",
  warning: "warn",
  error: "error",
};

export interface MeyToastsProps {
  items: MeyToastItem[];
  onDismiss: (id: string) => void;
  /** Auto-dismiss after ms; 0 disables. Default 6000. */
  timeout?: number;
  /** Accessible name. Default "Notifications". */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * MeyToasts — the bottom-right notification stack (status-bar bell
 * popover's sibling). Items auto-dismiss after `timeout`; the close
 * button dismisses immediately. Fixed-positioned; offsets above the
 * Mey wallpaper tray via --mey-wallpaper-inset.
 */
export function MeyToasts({ items, onDismiss, timeout = 6000, label = "Notifications", className, style }: MeyToastsProps) {
  useEffect(() => {
    if (timeout <= 0) return;
    const timers = items.map((item) => setTimeout(() => onDismiss(item.id), timeout));
    return () => timers.forEach(clearTimeout);
  }, [items, onDismiss, timeout]);

  if (items.length === 0) return null;

  return (
    <div
      data-mey-toasts
      role="status"
      aria-label={label}
      className={["mey-toasts", className].filter(Boolean).join(" ")}
      style={style}
    >
      {items.map((item) => {
        const tone = item.tone ?? "info";
        return (
          <div key={item.id} className="mey-toast" data-tone={tone} data-mey-toast={item.id}>
            <span className="mey-toast__icon" aria-hidden="true">
              <MeyIcon name={TONE_ICONS[tone]} size={16} />
            </span>
            <div className="mey-toast__body">
              {item.title && <p className="mey-toast__title">{item.title}</p>}
              <p className="mey-toast__message">{item.message}</p>
            </div>
            <button
              type="button"
              className="mey-toast__close"
              aria-label="Dismiss notification"
              onClick={() => onDismiss(item.id)}
            >
              <MeyIcon name="x" size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
