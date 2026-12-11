"use client";

import { useEffect, useMemo, useRef, useState, type HTMLAttributes, type KeyboardEvent, type ReactNode } from "react";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import "./chat.css";

export interface MeyChatComposerAttachment {
  id: string;
  label: string;
}

export interface MeyChatComposerMenuItem {
  id: string;
  label: string;
  description?: string;
}

export interface MeyChatComposerProps extends Omit<HTMLAttributes<HTMLDivElement>, "onSelect"> {
  /** Element brand — voices the plate. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Controlled text. Omit for uncontrolled (defaultValue). */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Enter (without Shift) submits the current text. */
  onSend?: (text: string) => void;
  /** When set and busy, the trailing button becomes a stop control. */
  onStop?: () => void;
  busy?: boolean;
  placeholder?: string;
  /** Footer-left slot (attach, agent picker, model picker…). */
  leading?: ReactNode;
  /** Footer-right slot; replaces the default send/stop button. */
  trailing?: ReactNode;
  attachments?: MeyChatComposerAttachment[];
  onRemoveAttachment?: (id: string) => void;
  /** Slash-command candidates for a leading `/query`. */
  slashItems?: MeyChatComposerMenuItem[];
  onSlashSelect?: (item: MeyChatComposerMenuItem) => void;
  /** Mention candidates for a trailing `@query` (files, agents…). */
  atItems?: MeyChatComposerMenuItem[];
  onAtSelect?: (item: MeyChatComposerMenuItem) => void;
  label?: string;
}

export interface MeyChatComposerImplProps extends MeyChatComposerProps {
  element: MeyElement;
}

/**
 * MeyChatComposer — the agent chat input: an autogrowing textarea plate
 * with a footer row (leading slots left, send/stop right), attachment
 * chips, and `/` slash-command + `@` mention menus with keyboard
 * navigation. Enter sends, Shift+Enter inserts a newline.
 */
export function MeyChatComposer(props: MeyChatComposerProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyChatComposer");
  const Impl = resolveMeyComponent<MeyChatComposerImplProps>(element, "MeyChatComposer", MeyChatComposerImpl);
  return <Impl {...props} element={element} />;
}

function MeyChatComposerImpl(props: MeyChatComposerImplProps) {
  const {
    element, value: valueProp, defaultValue = "", onValueChange, onSend, onStop, busy,
    placeholder = "Message…", leading, trailing, attachments, onRemoveAttachment,
    slashItems, onSlashSelect, atItems, onAtSelect, label, className, style, ...rest
  } = props;
  const theme = useMeyElementTheme(element);
  const [inner, setInner] = useState(defaultValue);
  const value = valueProp ?? inner;
  const [active, setActive] = useState(0);
  const [dismissedFor, setDismissedFor] = useState<string | null>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);

  const setValue = (next: string) => {
    if (valueProp === undefined) setInner(next);
    onValueChange?.(next);
  };

  const slashQuery = useMemo(() => {
    const m = value.match(/^\/([^\s/]*)$/);
    return m ? m[1] : null;
  }, [value]);
  const atQuery = useMemo(() => {
    const m = value.match(/(?:^|\s)@([\w./-]*)$/);
    return m ? m[1] : null;
  }, [value]);

  const menuKind = slashQuery !== null && slashItems ? "slash" : atQuery !== null && atItems ? "at" : null;
  const query = menuKind === "slash" ? slashQuery : atQuery;
  const candidates = useMemo(() => {
    if (!menuKind || query === null) return [];
    const all = menuKind === "slash" ? slashItems ?? [] : atItems ?? [];
    const q = query.toLowerCase();
    return q ? all.filter((i) => i.label.toLowerCase().includes(q)) : all;
  }, [menuKind, query, slashItems, atItems]);

  const menuOpen = menuKind !== null && candidates.length > 0 && dismissedFor !== `${menuKind}:${query}`;
  const clampedActive = Math.min(active, Math.max(0, candidates.length - 1));

  useEffect(() => {
    const el = areaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [value]);

  const pick = (item: MeyChatComposerMenuItem) => {
    if (menuKind === "slash") {
      setValue(`/${item.label} `);
      onSlashSelect?.(item);
    } else {
      setValue(value.replace(/@[\w./-]*$/, `@${item.label} `));
      onAtSelect?.(item);
    }
    setActive(0);
    areaRef.current?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (menuOpen) {
      if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => (a + 1) % candidates.length); return; }
      if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => (a - 1 + candidates.length) % candidates.length); return; }
      if (e.key === "Escape") { e.preventDefault(); setDismissedFor(`${menuKind}:${query}`); return; }
      if (e.key === "Enter" || e.key === "Tab") {
        const item = candidates[clampedActive];
        if (item) { e.preventDefault(); pick(item); return; }
      }
    }
    if (e.key === "Enter" && !e.shiftKey && onSend) {
      e.preventDefault();
      if (value.trim()) onSend(value);
    }
  };

  return (
    <div
      {...rest}
      className={["mey-chat-composer", className].filter(Boolean).join(" ")}
      style={{ ...theme.vars, ...style }}
      data-mey-chat
      data-element={element}
    >
      {attachments && attachments.length > 0 && (
        <div className="mey-chat-composer__chips">
          {attachments.map((a) => (
            <span key={a.id} className="mey-chat-composer__chip">
              {a.label}
              {onRemoveAttachment && (
                <button type="button" aria-label={`Remove ${a.label}`} onClick={() => onRemoveAttachment(a.id)}>×</button>
              )}
            </span>
          ))}
        </div>
      )}
      <div className="mey-chat-composer__card">
        {menuOpen && (
          <div className="mey-chat-composer__menu" role="listbox" aria-label={menuKind === "slash" ? "Commands" : "Mentions"}>
            {candidates.map((item, i) => (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={i === clampedActive}
                className={["mey-chat-composer__menu-item", i === clampedActive ? "is-active" : ""].filter(Boolean).join(" ")}
                onMouseEnter={() => setActive(i)}
                onClick={() => pick(item)}
              >
                <span className="mey-chat-composer__menu-label">{menuKind === "slash" ? `/${item.label}` : `@${item.label}`}</span>
                {item.description && <span className="mey-chat-composer__menu-desc">{item.description}</span>}
              </button>
            ))}
          </div>
        )}
        <textarea
          ref={areaRef}
          aria-label={label ?? "Message"}
          className="mey-chat-composer__input"
          placeholder={placeholder}
          value={value}
          rows={1}
          onChange={(e) => { setValue(e.target.value); setActive(0); }}
          onKeyDown={onKeyDown}
        />
        {(leading || trailing || onSend || onStop) && (
          <div className="mey-chat-composer__footer">
            <div className="mey-chat-composer__leading">{leading}</div>
            <div className="mey-chat-composer__trailing">
              {trailing ??
                (busy && onStop ? (
                  <button type="button" className="mey-chat-composer__stop" aria-label="Stop" onClick={onStop}>
                    <span className="mey-chat-composer__stop-square" />
                  </button>
                ) : onSend ? (
                  <button
                    type="button"
                    className="mey-chat-composer__send"
                    aria-label="Send"
                    disabled={!value.trim()}
                    onClick={() => value.trim() && onSend(value)}
                  >
                    ↑
                  </button>
                ) : null)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
