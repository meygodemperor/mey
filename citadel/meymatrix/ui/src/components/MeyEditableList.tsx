"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "../cn";
import { isMeyCoreElement, type MeyCoreElement, type MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import { MeyButton } from "./MeyButton";
import { MeyActionButton } from "./MeyActionButton";
import { MeyInput } from "../controls/MeyInput";

export interface MeyEditableListProps {
  /** Element brand — voices the controls. Falls back to MeyProvider. */
  element?: MeyElement;
  items: string[];
  onChange: (items: string[]) => void;
  /** Add-button label. Default "Add". */
  addLabel?: ReactNode;
  /** Add-button shape. Default "text". */
  addButton?: "text" | "action";
  /** Element voicing the action add button. Defaults to the ambient element. */
  actionElement?: MeyCoreElement;
  /** Element voicing remove buttons. When set, removes render as red-style
   * action buttons instead of ghost text buttons. */
  removeElement?: MeyCoreElement;
  /** Extra control per row, rendered between the text input and remove. */
  rowSuffix?: (item: string, index: number) => ReactNode;
  /** Extra control in the add row, rendered between the input and add button. */
  addSuffix?: ReactNode;
  /** Placeholder for the add input and new rows. */
  placeholder?: string;
  /** Where new items land (and where the add row sits). Default "bottom". */
  addPosition?: "top" | "bottom";
  /** Remove buttons disable at or below this count. Default 0. */
  minItems?: number;
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
  /** Extra token overrides, applied after the element theme. */
  cssVars?: CSSProperties;
}

export interface MeyEditableListImplProps extends MeyEditableListProps {
  element: MeyElement;
}

/**
 * MeyEditableList — a string list with inline rename, per-row remove, and
 * an add row. Emits new arrays; never mutates.
 */
export function MeyEditableList(props: MeyEditableListProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyEditableList");
  const Impl = resolveMeyComponent<MeyEditableListImplProps>(
    element,
    "MeyEditableList",
    MeyEditableListFallback,
  );
  return <Impl {...props} element={element} />;
}

function MeyEditableListFallback({
  element,
  items,
  onChange,
  addLabel = "Add",
  addButton = "text",
  actionElement,
  removeElement,
  rowSuffix,
  addSuffix,
  placeholder = "New item",
  addPosition = "bottom",
  minItems = 0,
  disabled = false,
  className,
  style,
  cssVars,
}: MeyEditableListImplProps) {
  const theme = useMeyElementTheme(element);
  const [draft, setDraft] = useState("");

  const rename = (index: number, text: string) => {
    const next = [...items];
    next[index] = text;
    onChange(next);
  };
  const remove = (index: number) => {
    if (items.length <= minItems) return;
    onChange(items.filter((_, i) => i !== index));
  };
  const add = () => {
    const text = draft.trim();
    if (!text) return;
    onChange(addPosition === "top" ? [text, ...items] : [...items, text]);
    setDraft("");
  };

  const addRow = (
    <div className="flex items-center gap-2">
      <MeyInput
        element={element}
        value={draft}
        placeholder={placeholder}
        disabled={disabled}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            add();
          }
        }}
        className="min-w-0 flex-1"
      />
      {addSuffix}
      {addButton === "action" ? (
        <MeyActionButton
          color={actionElement ?? (isMeyCoreElement(element) ? element : "sun")}
          icon="plus"
          label={typeof addLabel === "string" ? addLabel : "Add item"}
          disabled={disabled || !draft.trim()}
          onClick={add}
        />
      ) : (
        <MeyButton element={element} type="button" size="sm" disabled={disabled} onClick={add}>
          {addLabel}
        </MeyButton>
      )}
    </div>
  );

  return (
    <div
      className={cn("grid gap-2", className)}
      style={{ ...theme.vars, ...cssVars, ...style }}
      data-mey-editable-list
      data-element={element}
    >
      {addPosition === "top" ? addRow : null}
      {items.map((item, index) => (
        <div key={`${index}-${item}`} className="flex items-center gap-2">
          <MeyInput
            element={element}
            value={item}
            placeholder={placeholder}
            disabled={disabled}
            onChange={(e) => rename(index, e.target.value)}
            className="min-w-0 flex-1"
          />
          {rowSuffix ? rowSuffix(item, index) : null}
          {removeElement ? (
            <MeyActionButton
              color={removeElement}
              icon="x"
              label={`Remove ${item || `item ${index + 1}`}`}
              disabled={disabled || items.length <= minItems}
              onClick={() => remove(index)}
            />
          ) : (
            <MeyButton
              element={element}
              type="button"
              size="sm"
              variant="ghost"
              aria-label={`Remove ${item || `item ${index + 1}`}`}
              disabled={disabled || items.length <= minItems}
              onClick={() => remove(index)}
            >
              ✕
            </MeyButton>
          )}
        </div>
      ))}
      {addPosition === "bottom" ? addRow : null}
    </div>
  );
}
