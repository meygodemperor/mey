"use client";

import type { HTMLAttributes, ReactNode } from "react";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import "./chat.css";

export interface MeyComposerProps extends HTMLAttributes<HTMLDivElement> {
  /** Element brand — voices the plate. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Leading slot (mic, attach…). */
  leading?: ReactNode;
  /** The input field itself (textarea/input supplied by the app). */
  children: ReactNode;
  /** Trailing slot (send, interrupt…). */
  trailing?: ReactNode;
}

export interface MeyComposerImplProps extends MeyComposerProps {
  element: MeyElement;
}

/** MeyComposer — the docked message plate at the foot of a conversation. */
export function MeyComposer(props: MeyComposerProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyComposer");
  const Impl = resolveMeyComponent<MeyComposerImplProps>(element, "MeyComposer", MeyComposerImpl);
  return <Impl {...props} element={element} />;
}

function MeyComposerImpl({ element, leading, children, trailing, className, style, ...rest }: MeyComposerImplProps) {
  const theme = useMeyElementTheme(element);
  const classes = ["mey-composer", className].filter(Boolean).join(" ");
  return (
    <div {...rest} className={classes} style={{ ...theme.vars, ...style }} data-mey-chat data-element={element}>
      {leading}
      <div className="mey-composer__plate" style={{ height: "2.75rem", paddingLeft: "0.9rem", paddingRight: "0.9rem" }}>
        <div className="mey-composer__field">{children}</div>
      </div>
      {trailing}
    </div>
  );
}
