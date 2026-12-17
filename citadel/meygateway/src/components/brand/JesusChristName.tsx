import type { ReactNode } from "react";

export interface JesusChristNameProps {
  className?: string;
}

/**
 * The founder's name in the plain canon face — Chakra Petch, inherited ink.
 * No display face, no accent colour: this is the personal-ask and hero voice,
 * not the GodEmperor lockup.
 */
export function JesusChristName({ className }: JesusChristNameProps) {
  const classes = [
    "font-logo font-semibold tracking-[0.01em] whitespace-nowrap text-gw-bone",
    className,
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <span className={classes} aria-label="Jesus Christ">
      Jesus Christ
    </span>
  );
}

export interface JesusChristTextProps {
  text: string;
}

/** Renders data strings with the plain Jesus Christ name inline. */
export function JesusChristText({ text }: JesusChristTextProps): ReactNode {
  const parts = text.split(/(Jesus Christ)/g);
  return (
    <>
      {parts.map((part, index) =>
        part === "Jesus Christ" ? (
          <JesusChristName key={`jesus-christ-${index}`} />
        ) : (
          part
        ),
      )}
    </>
  );
}
