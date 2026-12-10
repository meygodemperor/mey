"use client";

import type { HTMLAttributes, ReactNode } from "react";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import "./chat.css";

export interface MeyMessageBubbleProps extends HTMLAttributes<HTMLDivElement> {
  /** Element brand — voices the plate. Falls back to MeyProvider. */
  element?: MeyElement;
  /** User plates take the accent fill; assistant plates take the card frame. */
  voice?: "user" | "assistant";
  children: ReactNode;
}

export interface MeyMessageBubbleImplProps extends MeyMessageBubbleProps {
  element: MeyElement;
}

/** MeyMessageBubble — one chat turn as a comic plate. */
export function MeyMessageBubble(props: MeyMessageBubbleProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyMessageBubble");
  const Impl = resolveMeyComponent<MeyMessageBubbleImplProps>(element, "MeyMessageBubble", MeyMessageBubbleImpl);
  return <Impl {...props} element={element} />;
}

function MeyMessageBubbleImpl({ element, voice = "assistant", className, style, children, ...rest }: MeyMessageBubbleImplProps) {
  const theme = useMeyElementTheme(element);
  const classes = ["mey-chat-bubble", `mey-chat-bubble--${voice}`, className].filter(Boolean).join(" ");
  return (
    <div
      {...rest}
      className={classes}
      style={{
        ...theme.vars,
        /* Plate essentials live inline so no cascade can flatten them. */
        ...(voice === "user"
          ? {
              paddingTop: "0.65rem",
              paddingRight: "0.95rem",
              paddingBottom: "0.65rem",
              paddingLeft: "0.95rem",
              fontSize: "14.5px",
              lineHeight: 1.5,
              border: "2px solid var(--mey-chat-ink)",
              boxShadow: "3px 3px 0 0 var(--mey-chat-ink)",
            }
          : {}),
        ...(voice === "assistant"
          ? {
              borderLeft: "4px solid var(--mey-chat-accent)",
              paddingLeft: "1.25rem",
              paddingTop: "0.5rem",
              paddingBottom: "0.5rem",
              paddingRight: 0,
              background: "transparent",
              boxShadow: "none",
            }
          : {}),
        ...style,
      }}
      data-mey-chat
      data-element={element}
      data-voice={voice}
    >
      {children}
    </div>
  );
}
