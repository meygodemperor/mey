"use client";

import type { CSSProperties, MouseEvent } from "react";
import "./mey-minimap.css";

export interface MeyMinimapProps {
  /** Source text to miniaturize (line count drives the bars). */
  content: string;
  /** Visible window as fractions of total height (0–1). */
  viewport?: { start: number; end: number };
  /** Fires with the clicked height fraction (0–1) for scroll-to. */
  onSeek?: (ratio: number) => void;
  /** Accessible name. Default "Minimap". */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

function barColor(line: string): string {
  const t = line.trimStart();
  if (t.startsWith("//") || t.startsWith("#") || t.startsWith("/*") || t.startsWith("*")) return "var(--mey-source-comment, #6a9955)";
  if (/^(import|export|from|return|const|let|function|if|for|while|new|class|type|interface)\b/.test(t)) return "var(--mey-source-key, #569cd6)";
  if (/^[A-Z]/.test(t)) return "var(--mey-source-type, #4ec9b0)";
  if (t.includes('"') || t.includes("'") || t.includes("`")) return "var(--mey-source-string, #ce9178)";
  return "#5a5a5a";
}

/**
 * MeyMinimap — the scaled code overview at the editor's right edge:
 * one bar per line, width ∝ line length, colored by a first-token
 * heuristic over the source palette slots, with an optional viewport
 * window and click-to-seek. Presentational; scroll sync is the app's.
 */
export function MeyMinimap({ content, viewport, onSeek, label = "Minimap", className, style }: MeyMinimapProps) {
  const lines = content.split("\n");
  const seek = (e: MouseEvent<HTMLDivElement>) => {
    if (!onSeek) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.height > 0) onSeek(Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)));
  };
  return (
    <div
      data-mey-minimap
      role={onSeek ? "slider" : undefined}
      aria-label={label}
      aria-hidden={onSeek ? undefined : true}
      tabIndex={onSeek ? 0 : undefined}
      onClick={seek}
      className={["mey-minimap", className].filter(Boolean).join(" ")}
      style={style}
    >
      <div className="mey-minimap__lines">
        {lines.map((line, i) => {
          const trimmed = line.trimStart();
          const indent = line.length - trimmed.length;
          const width = Math.min(100, 12 + trimmed.length * 1.55);
          return (
            <div key={i} className="mey-minimap__line" style={{ paddingLeft: `${indent * 2}px` }}>
              <span
                className="mey-minimap__bar"
                style={{ width: `${width}%`, background: barColor(line), opacity: trimmed ? undefined : 0 }}
              />
            </div>
          );
        })}
      </div>
      {viewport && (
        <div
          className="mey-minimap__viewport"
          style={{
            top: `${viewport.start * 100}%`,
            height: `${Math.max(2, (viewport.end - viewport.start) * 100)}%`,
          }}
        />
      )}
    </div>
  );
}
