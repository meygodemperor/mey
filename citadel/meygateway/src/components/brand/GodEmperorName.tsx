import type { ReactNode } from "react";

export interface GodEmperorNameProps {
  className?: string;
}

/**
 * The founder's superhero name. `GOD` keeps the sun canon: red,
 * uppercase, Ruthless Wreckin. `Emperor` is Chakra Petch in the active ink, so
 * it reads white in dark mode and black in light mode.
 */
export function GodEmperorName({ className }: GodEmperorNameProps) {
  const classes = ["god-emperor", className].filter(Boolean).join(" ");
  return (
    <span className={classes} aria-label="GodEmperor">
      <span className="god-emperor__god" aria-hidden="true">
        GOD
      </span>
      <span className="god-emperor__emperor" aria-hidden="true">
        Emperor
      </span>
    </span>
  );
}

export interface GodEmperorTextProps {
  text: string;
}

/** Renders data strings with the styled GodEmperor lockup inline. */
export function GodEmperorText({ text }: GodEmperorTextProps): ReactNode {
  const parts = text.split(/(GodEmperor)/g);
  return (
    <>
      {parts.map((part, index) =>
        part === "GodEmperor" ? (
          <GodEmperorName key={`god-emperor-${index}`} />
        ) : (
          part
        ),
      )}
    </>
  );
}
