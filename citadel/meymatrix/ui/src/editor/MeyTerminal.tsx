"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import "./mey-terminal.css";

export interface MeyTerminalProps {
  /** Initial scrollback lines (uncontrolled). */
  initialLines?: string[];
  /** Prompt glyph/node before the input. Default "➜". */
  prompt?: ReactNode;
  /** Fires with the entered command; returned lines append to the log.
   * Return ["__CLEAR__"] to clear the scrollback. */
  onCommand?: (command: string) => string[] | void;
  /** Fires for every submitted command (even without output lines). */
  onSubmit?: (command: string) => void;
  placeholder?: string;
  /** Accessible name. Default "Terminal". */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * MeyTerminal — a minimal shell surface: scrollback log + prompt input.
 * The app owns command semantics via onCommand (echo + output lines are
 * appended here). ANSI sequences are NOT parsed in v1 — emit plain text
 * or pre-split spans via onCommand's string lines.
 */
export function MeyTerminal({
  initialLines = [],
  prompt = "➜",
  onCommand,
  onSubmit,
  placeholder = "type a command…",
  label = "Terminal",
  className,
  style,
}: MeyTerminalProps) {
  const [lines, setLines] = useState<string[]>(initialLines);
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [lines]);

  const submit = () => {
    const cmd = input;
    setInput("");
    onSubmit?.(cmd);
    const out = onCommand?.(cmd) ?? [];
    setLines((prev) => {
      if (out[0] === "__CLEAR__") return [];
      const echo = cmd.trim() ? [`${typeof prompt === "string" ? prompt : "➜"}  ${cmd}`] : [];
      return [...prev, ...echo, ...out];
    });
  };

  return (
    <div
      ref={scrollRef}
      data-mey-terminal
      role="log"
      aria-label={label}
      className={["mey-terminal", className].filter(Boolean).join(" ")}
      style={style}
    >
      <div className="mey-terminal__log">
        {lines.map((line, i) => (
          <div key={i} className="mey-terminal__line">
            {line || "\u00a0"}
          </div>
        ))}
      </div>
      <form
        className="mey-terminal__form"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <span className="mey-terminal__prompt" aria-hidden="true">
          {prompt}
        </span>
        <input
          aria-label="Terminal input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="mey-terminal__input"
          placeholder={placeholder}
          autoComplete="off"
          spellCheck={false}
        />
      </form>
    </div>
  );
}
