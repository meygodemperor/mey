import type { HTMLAttributes } from "react";

/**
 * MeyKbd — a keycap chip for shortcut hints ("Ctrl", "Shift", "P").
 * Compose sequences with MeyKbdSequence or plain "+" separators.
 * Styles live in controls.css (.mey-kbd + .mey-kbd-seq).
 */
export function MeyKbd({ className, children, ...rest }: HTMLAttributes<HTMLElement>) {
  return (
    <kbd className={["mey-kbd", className].filter(Boolean).join(" ")} {...rest}>
      {children}
    </kbd>
  );
}

export interface MeyKbdSequenceProps extends HTMLAttributes<HTMLSpanElement> {
  /** Key names joined with "+" visual separators, e.g. "Ctrl+Shift+P". */
  keys: string;
}

/** A shortcut sequence as keycap chips: Ctrl + Shift + P. */
export function MeyKbdSequence({ keys, className, ...rest }: MeyKbdSequenceProps) {
  return (
    <span className={["mey-kbd-seq", className].filter(Boolean).join(" ")} {...rest}>
      {keys.split("+").map((key, i) => (
        <span key={i} className="mey-kbd-seq__part">
          {i > 0 && (
            <span aria-hidden="true" className="mey-kbd-seq__plus">
              +
            </span>
          )}
          <MeyKbd>{key}</MeyKbd>
        </span>
      ))}
    </span>
  );
}
