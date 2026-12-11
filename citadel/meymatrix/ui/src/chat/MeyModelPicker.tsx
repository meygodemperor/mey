"use client";

import { useMemo, useState, type FocusEvent, type HTMLAttributes } from "react";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import "./chat.css";

export interface MeyModelOption {
  id: string;
  name: string;
  providerID: string;
  providerName?: string;
}

export interface MeyModelPickerProps extends Omit<HTMLAttributes<HTMLDivElement>, "onChange"> {
  /** Element brand — voices the plate. Falls back to MeyProvider. */
  element?: MeyElement;
  models: MeyModelOption[];
  /** Selected model id. */
  value?: string;
  onChange?: (model: MeyModelOption) => void;
  placeholder?: string;
  disabled?: boolean;
}

export interface MeyModelPickerImplProps extends MeyModelPickerProps {
  element: MeyElement;
}

/**
 * MeyModelPicker — the composer model button (`Provider / Model ⌄`)
 * with a searchable popover grouped by provider. Selection reports the
 * full option; the button label derives from the current value.
 */
export function MeyModelPicker(props: MeyModelPickerProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyModelPicker");
  const Impl = resolveMeyComponent<MeyModelPickerImplProps>(element, "MeyModelPicker", MeyModelPickerImpl);
  return <Impl {...props} element={element} />;
}

function MeyModelPickerImpl({ element, models, value, onChange, placeholder = "Select model", disabled, className, style, ...rest }: MeyModelPickerImplProps) {
  const theme = useMeyElementTheme(element);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const current = models.find((m) => m.id === value);
  const label = current ? `${current.providerName ?? current.providerID} / ${current.name}` : placeholder;
  const providerLabel = current ? (current.providerName ?? current.providerID) : null;

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q ? models.filter((m) => `${m.providerName ?? m.providerID} ${m.name}`.toLowerCase().includes(q)) : models;
    const map = new Map<string, MeyModelOption[]>();
    for (const m of filtered) {
      const key = m.providerName ?? m.providerID;
      const arr = map.get(key) ?? [];
      arr.push(m);
      map.set(key, arr);
    }
    return [...map.entries()];
  }, [models, query]);

  const onBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
  };

  return (
    <div
      {...rest}
      className={["mey-model-picker", className].filter(Boolean).join(" ")}
      style={{ ...theme.vars, ...style }}
      data-mey-chat
      data-element={element}
      onBlur={onBlur}
    >
      <button
        type="button"
        className="mey-model-picker__button"
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
      >
        {providerLabel && current ? (
          <>
            <span className="mey-model-picker__provider">{providerLabel}</span>
            <span aria-hidden="true" className="mey-model-picker__sep">/</span>
            <span className="mey-model-picker__button-label">{current.name}</span>
          </>
        ) : (
          <span className="mey-model-picker__button-label">{label}</span>
        )}
        <span className="mey-model-picker__chevron" aria-hidden="true">⌄</span>
      </button>
      {open && (
        <div className="mey-model-picker__pop" role="listbox" aria-label="Models">
          <input
            className="mey-model-picker__search"
            placeholder="Search models…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search models"
          />
          <div className="mey-model-picker__list">
            {groups.length === 0 && <div className="mey-model-picker__empty">No models match</div>}
            {groups.map(([provider, list]) => (
              <div key={provider} className="mey-model-picker__group">
                <div className="mey-model-picker__group-label">{provider}</div>
                {list.map((m) => (
                  <button
                    key={`${m.providerID}/${m.id}`}
                    type="button"
                    role="option"
                    aria-selected={m.id === value}
                    className={["mey-model-picker__item", m.id === value ? "is-selected" : ""].filter(Boolean).join(" ")}
                    onClick={() => { onChange?.(m); setOpen(false); setQuery(""); }}
                  >
                    {m.name}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
