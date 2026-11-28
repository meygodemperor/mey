"use client";

import { type CSSProperties, type ReactNode } from "react";
import { cn } from "../cn";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyMode, themeVarsFor } from "../brand/MeyMode";
import "./mey-inspector.css";

export type MeyInspectorFieldType = "text" | "number" | "select" | "color" | "boolean" | "expression";

export interface MeyInspectorField {
  /** Stable id — also the key. */
  id: string;
  label: string;
  type: MeyInspectorFieldType;
  /** Current value (rendered; v1 is read-only chrome). */
  value?: string | number | boolean;
  /** Options for `select`. */
  options?: string[];
  /** Group heading before this field. */
  group?: string;
}

export interface MeyInspectorProps {
  /** Element brand — voices the rail. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Rows, rendered in order; a `group` starts a new section. */
  fields: MeyInspectorField[];
  /** Section heading shown above the first group. */
  title?: ReactNode;
  label?: string;
  className?: string;
  style?: CSSProperties;
}

export interface MeyInspectorImplProps extends MeyInspectorProps {
  element: MeyElement;
}

/**
 * MeyInspector — the right-rail property sheet.
 *
 * Schema-driven: an array of typed fields renders label/value rows in
 * groups. The schema shape is deliberately the same one a card template's
 * `TemplateVariable`s map onto, so the future DSL fills this rail without a
 * rewrite. Read-only v1 — editing lands with the DSL.
 */
export function MeyInspector(props: MeyInspectorProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyInspector");
  const Impl = resolveMeyComponent<MeyInspectorImplProps>(element, "MeyInspector", MeyInspectorImpl);
  return <Impl {...props} element={element} />;
}

function formatValue(field: MeyInspectorField): string {
  if (field.value === undefined || field.value === null) return "—";
  if (field.type === "boolean") return field.value ? "on" : "off";
  if (field.type === "color" && typeof field.value === "string") return field.value;
  return String(field.value);
}

export function MeyInspectorImpl({
  element,
  fields,
  title,
  label = "Inspector",
  className,
  style,
}: MeyInspectorImplProps) {
  const { mode } = useMeyMode();
  const theme = themeVarsFor(element, mode);
  const sections: Array<{ group: string | undefined; rows: MeyInspectorField[] }> = [];
  for (const field of fields) {
    const last = sections[sections.length - 1];
    if (last && last.group === field.group) last.rows.push(field);
    else sections.push({ group: field.group, rows: [field] });
  }

  return (
    <div
      data-mey-inspector
      data-element={element}
      role="region"
      aria-label={label}
      className={cn("mey-inspector", className)}
      style={{ ...theme, ...style }}
    >
      {title != null && <div className="mey-inspector__title">{title}</div>}
      {sections.map((section, i) => (
        <section key={section.group ?? i} className="mey-inspector__section">
          {section.group && <h4 className="mey-inspector__group">{section.group}</h4>}
          <dl className="mey-inspector__rows">
            {section.rows.map((field) => (
              <div key={field.id} className="mey-inspector__row" data-type={field.type}>
                <dt className="mey-inspector__label">{field.label}</dt>
                <dd
                  className={cn(
                    "mey-inspector__value",
                    field.type === "color" && "mey-inspector__value--color",
                    field.type === "expression" && "mey-inspector__value--mono",
                  )}
                >
                  {field.type === "color" && typeof field.value === "string" && (
                    <span className="mey-inspector__swatch" aria-hidden="true" style={{ background: field.value }} />
                  )}
                  {formatValue(field)}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}
