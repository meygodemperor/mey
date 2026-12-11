"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { cn } from "../cn";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyMode, themeVarsFor } from "../brand/MeyMode";
import "./mey-source-view.css";

export interface MeySourceViewProps {
  /** Element brand — voices the surface. Falls back to MeyProvider. */
  element?: MeyElement;
  /** The source text. */
  value?: string;
  /** Line-count gutter starts at 1. */
  startLine?: number;
  /** Language key for the token palette: "yaml" | "json" | "bash" | "text" |
   * "tsx" | "ts" (keywords/types/calls/strings/comments). Default "yaml". */
  language?: "yaml" | "json" | "bash" | "text" | "tsx" | "ts";
  /** Monospace font size in px. Default 12.5. */
  fontSize?: number;
  /** Highlighted line (1-based; initial value — clicks move it). */
  activeLine?: number;
  /** Fires when a line is clicked/activated. */
  onLineActivate?: (line: number) => void;
  label?: string;
  className?: string;
  style?: CSSProperties;
}

export interface MeySourceViewImplProps extends MeySourceViewProps {
  element: MeyElement;
}

/**
 * MeySourceView — the code surface.
 *
 * Line-numbered, token-coloured, read-only v1 (the editing surface lands
 * when a DSL needs it). The gutter and the text scroll together in one
 * horizontal band so lines never drift.
 */
export function MeySourceView(props: MeySourceViewProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeySourceView");
  const Impl = resolveMeyComponent<MeySourceViewImplProps>(element, "MeySourceView", MeySourceViewImpl);
  return <Impl {...props} element={element} />;
}

interface Token {
  text: string;
  cls: string;
}

const KEY_TOKEN = /"(?:[^"\\]|\\.)*"|'[^']*'/g;
const VALUE_TOKEN = /\b(true|false|null|~)\b|\b\d+(?:\.\d+)?\b/g;

const TS_KEYWORDS = new Set([
  "import", "export", "from", "const", "let", "var", "function", "return", "if", "else",
  "for", "while", "do", "new", "type", "interface", "extends", "implements", "class",
  "async", "await", "default", "typeof", "instanceof", "in", "of", "switch", "case",
  "break", "continue", "delete", "void", "yield", "throw", "try", "catch", "finally",
  "readonly", "public", "private", "protected", "static", "abstract", "enum", "namespace",
]);

function tokenizeTsx(line: string): Token[] {
  const tokens: Token[] = [];
  let plain = "";
  const flush = () => {
    if (plain) tokens.push({ text: plain, cls: "tok-plain" });
    plain = "";
  };
  const push = (text: string, cls: string) => {
    flush();
    tokens.push({ text, cls });
  };
  let i = 0;
  while (i < line.length) {
    const rest = line.slice(i);
    const comment = /^\/\/.*$|^\/\*.*?\*\//.exec(rest);
    if (comment) {
      push(comment[0], "tok-comment");
      i += comment[0].length;
      continue;
    }
    const str = /^(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)/.exec(rest);
    if (str) {
      push(str[0], "tok-string");
      i += str[0].length;
      continue;
    }
    const num = /^\d+(?:\.\d+)?/.exec(rest);
    if (num && (i === 0 || /[^\w.$]/.test(line[i - 1]))) {
      push(num[0], "tok-literal");
      i += num[0].length;
      continue;
    }
    const ident = /^[A-Za-z_$][\w$]*/.exec(rest);
    if (ident) {
      const word = ident[0];
      const after = rest[word.length] ?? "";
      if (word === "true" || word === "false" || word === "null" || word === "undefined" || word === "this") push(word, "tok-literal");
      else if (TS_KEYWORDS.has(word)) push(word, "tok-key");
      else if (/^[A-Z]/.test(word)) push(word, "tok-type");
      else if (after === "(") push(word, "tok-fn");
      else plain += word;
      i += word.length;
      continue;
    }
    plain += line[i];
    i += 1;
  }
  flush();
  return tokens.length ? tokens : [{ text: line, cls: "tok-plain" }];
}

function tokenize(line: string, language: MeySourceViewProps["language"]): Token[] {
  if (language === "text") return [{ text: line, cls: "tok-plain" }];
  if (language === "tsx" || language === "ts") return tokenizeTsx(line);
  if (language === "bash") {
    if (line.trimStart().startsWith("#")) return [{ text: line, cls: "tok-comment" }];
    const cmd = /^(\s*)([A-Za-z_][\w.-]*(?:=[^\s]*)?)/.exec(line);
    if (!cmd) return [{ text: line, cls: "tok-plain" }];
    const tokens: Token[] = [];
    if (cmd[1]) tokens.push({ text: cmd[1], cls: "tok-plain" });
    tokens.push({ text: cmd[2], cls: "tok-key" });
    let last = cmd[0].length;
    for (const m of line.slice(last).matchAll(KEY_TOKEN)) {
      const at = last + (m.index ?? 0);
      if (at > last) tokens.push({ text: line.slice(last, at), cls: "tok-plain" });
      tokens.push({ text: m[0], cls: "tok-string" });
      last = at + m[0].length;
    }
    if (last < line.length) tokens.push({ text: line.slice(last), cls: "tok-plain" });
    return tokens;
  }
  const tokens: Token[] = [];
  // Split on keys first (`key:` at line start, yaml-style), then colour the rest.
  const keyMatch = /^\s*(?:-\s*)?([^:#\s][^:]*?):/.exec(line);
  let rest = line;
  let prefix = "";
  if (keyMatch) {
    prefix = line.slice(0, line.indexOf(keyMatch[1]) + keyMatch[1].length + 1);
    rest = line.slice(prefix.length);
    tokens.push({ text: prefix, cls: "tok-key" });
  }
  let last = 0;
  for (const m of rest.matchAll(KEY_TOKEN)) {
    if (m.index > last) tokens.push({ text: rest.slice(last, m.index), cls: "tok-plain" });
    tokens.push({ text: m[0], cls: "tok-string" });
    last = m.index + m[0].length;
  }
  const tail = rest.slice(last);
  let tailLast = 0;
  for (const m of tail.matchAll(VALUE_TOKEN)) {
    if (m.index > tailLast) tokens.push({ text: tail.slice(tailLast, m.index), cls: "tok-plain" });
    tokens.push({ text: m[0], cls: "tok-literal" });
    tailLast = m.index + m[0].length;
  }
  if (tailLast < tail.length) tokens.push({ text: tail.slice(tailLast), cls: "tok-plain" });
  return tokens;
}

export function MeySourceViewImpl({
  element,
  value = "",
  startLine = 1,
  language = "yaml",
  fontSize = 12.5,
  activeLine: activeLineProp,
  onLineActivate,
  label = "Source",
  className,
  style,
}: MeySourceViewImplProps) {
  const { mode } = useMeyMode();
  const theme = themeVarsFor(element, mode);
  const lines = useMemo(() => value.split("\n"), [value]);
  const [innerActive, setInnerActive] = useState<number | null>(activeLineProp ?? null);
  const activeLine = activeLineProp ?? innerActive;
  const activate = (line: number) => {
    if (activeLineProp === undefined) setInnerActive(line);
    onLineActivate?.(line);
  };
  return (
    <div
      data-mey-source-view
      data-element={element}
      data-language={language}
      role="region"
      aria-label={label}
      className={cn("mey-source-view", className)}
      style={{ ...theme, ...({ "--source-font-size": `${fontSize}px` } as CSSProperties), ...style }}
      tabIndex={0}
    >
      <div className="mey-source-view__gutter" aria-hidden="true">
        {lines.map((_, i) => (
          <div key={i} className="mey-source-view__lineno" data-active={startLine + i === activeLine || undefined}>
            {startLine + i}
          </div>
        ))}
      </div>
      <pre className="mey-source-view__code">
        <code>
          {lines.map((line, i) => (
            <div
              key={i}
              className="mey-source-view__line"
              data-active={startLine + i === activeLine || undefined}
              onClick={() => activate(startLine + i)}
            >
              {line.length === 0 ? (
                <span className="tok-plain">&nbsp;</span>
              ) : (
                tokenize(line, language).map((t, j) => (
                  <span key={j} className={t.cls}>
                    {t.text}
                  </span>
                ))
              )}
            </div>
          ))}
        </code>
      </pre>
    </div>
  );
}
