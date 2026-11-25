import type { CSSProperties } from "react";
import { MeyButton, type MeyButtonSize, type MeyButtonVariant } from "@meymatrix/ui";

export interface FoundingButtonProps {
  label: string;
  note?: string;
  href?: string;
  size?: MeyButtonSize;
  variant?: MeyButtonVariant;
  /** The section accent, so the action belongs to its enterprise. */
  accent?: string;
  /** Readable ink on a filled accent. */
  ink?: string;
  /** Wrapper classes (the `gw-founding` column). */
  className?: string;
  /** Classes for the button itself (e.g. a section's accent fill). */
  buttonClassName?: string;
  /** Classes for the note line under the button. */
  noteClassName?: string;
}

/**
 * A campaign action. With `href`, it is a real PayPal (or Discord) link. Without
 * one, it is announced as disabled and tells the reader when the link lands.
 */
export function FoundingButton({
  label,
  note,
  href,
  size = "default",
  variant = "outline",
  accent,
  ink,
  className,
  buttonClassName,
  noteClassName,
}: FoundingButtonProps) {
  const style = (accent
    ? {
        "--accent": accent,
        "--accent-ink": `color-mix(in srgb, ${accent} 62%, #ffffff)`,
        "--primary": accent,
        "--primary-foreground": ink ?? "#ffffff",
      }
    : {}) as CSSProperties;

  const wrapperClass = ["gw-founding", className].filter(Boolean).join(" ");

  if (href) {
    return (
      <span className={wrapperClass}>
        <MeyButton
          element="way"
          href={href}
          variant={variant}
          size={size}
          title={note ?? label}
          className={["gw-founding__button-live", buttonClassName].filter(Boolean).join(" ")}
          style={style}
        >
          {label}
        </MeyButton>
        {note ? (
          <span className={["gw-founding__note", noteClassName].filter(Boolean).join(" ")}>{note}</span>
        ) : null}
      </span>
    );
  }

  return (
    <span className={wrapperClass}>
      <MeyButton
        element="way"
        type="button"
        variant={variant}
        size={size}
        aria-disabled="true"
        title={note ?? "Opening soon"}
        className={["gw-founding__button", buttonClassName].filter(Boolean).join(" ")}
        style={style}
      >
        {label}
      </MeyButton>
      <span className={["gw-founding__note", noteClassName].filter(Boolean).join(" ")}>
        {note ?? "Opening soon"}
      </span>
    </span>
  );
}

export default FoundingButton;
