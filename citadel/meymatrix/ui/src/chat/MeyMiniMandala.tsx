"use client";

import type { CSSProperties, HTMLAttributes } from "react";
import type { MeyCoreElement, MeyElement } from "../elements";
import type { MeyGatewayElement } from "../gateway/elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import { MeyAxial } from "../axial/MeyAxial";
import { MeyGateway } from "../gateway/MeyGateway";
import { MeyEyeTag } from "../eye/MeyEyeTag";
import "./chat.css";

export type MeyMiniMandalaOrigin = "sun" | "lightning" | "way";

export interface MeyMiniMandalaItem {
  element: MeyGatewayElement;
  /** Bottom-tag word for this eye. Empty seats render bare. */
  tag?: string;
}

export interface MeyMiniMandalaProps extends HTMLAttributes<HTMLDivElement> {
  /** Element brand — voices the plate. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Seating origin: sun/lightning axial, or the way gateway. */
  origin?: MeyMiniMandalaOrigin;
  /** Optional caption above the mandala. */
  title?: string;
  /** Per-eye bottom tags. */
  items: MeyMiniMandalaItem[];
  style?: CSSProperties;
}

export interface MeyMiniMandalaImplProps extends MeyMiniMandalaProps {
  element: MeyElement;
}

/**
 * MeyMiniMandala — a mandala shrunk into a chat plate: the eyes seated by
 * origin with each element's word riding its bottom tag. Generic by
 * design — mandala contents, board status, or any per-element comparison.
 */
export function MeyMiniMandala(props: MeyMiniMandalaProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyMiniMandala");
  const Impl = resolveMeyComponent<MeyMiniMandalaImplProps>(element, "MeyMiniMandala", MeyMiniMandalaImpl);
  return <Impl {...props} element={element} />;
}

function MeyMiniMandalaImpl({ element, origin = "sun", title, items, className, style, ...rest }: MeyMiniMandalaImplProps) {
  const theme = useMeyElementTheme(element);
  const tagOf = new Map(items.map((item) => [item.element, item.tag]));
  const tags = (eye: MeyCoreElement) => {
    const tag = tagOf.get(eye as MeyGatewayElement);
    if (!tag) return undefined;
    return {
      bottomTag: (
        <MeyEyeTag element="sun" variant="solid" size="sm">
          {tag}
        </MeyEyeTag>
      ),
    };
  };
  const label = title ?? "Mini mandala";
  return (
    <div
      {...rest}
      className={["mey-mini-mandala", className].filter(Boolean).join(" ")}
      style={{
        ...theme.vars,
        /* No box: the mandala floats directly in the message flow. */
        padding: "0.2rem 0.25rem 0.1rem",
        ...style,
      }}
      data-mey-chat
      data-element={element}
      data-origin={origin}
    >
      {title && (
        <p
          className="mey-mini-mandala__title"
          style={{
            margin: "0 0 0.1rem",
            textAlign: "center",
            fontFamily: "var(--mey-font-heading)",
            fontSize: "1.3rem",
            fontWeight: 700,
            letterSpacing: "0.02em",
          }}
        >
          {title}
        </p>
      )}
      {/* Pull the seating tight under the title and crop the geometry's
          dead space below the bottom eye — both read as empty gaps. */}
      <div style={{ marginTop: title ? "-2.6rem" : "-1.8rem", marginBottom: "-4rem" }}>
        {origin === "way" ? (
          <MeyGateway fluid label={label} tags={tags} />
        ) : (
          <MeyAxial origin={origin} fluid label={label} tags={tags} />
        )}
      </div>
    </div>
  );
}
