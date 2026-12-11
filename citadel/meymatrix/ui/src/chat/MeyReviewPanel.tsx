"use client";

import { useState, type HTMLAttributes } from "react";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import { MeyDiffView } from "./MeyDiffView";
import "./chat.css";

export interface MeyReviewFile {
  file: string;
  patch?: string;
}

export interface MeyReviewPanelProps extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  /** Element brand — voices the plate. Falls back to MeyProvider. */
  element?: MeyElement;
  files: MeyReviewFile[];
  title?: string;
  emptyText?: string;
  onClose?: () => void;
}

export interface MeyReviewPanelImplProps extends MeyReviewPanelProps {
  element: MeyElement;
}

function diffCounts(patch?: string) {
  let add = 0, del = 0;
  for (const line of (patch ?? "").split("\n")) {
    if (line.startsWith("+") && !line.startsWith("+++")) add++;
    else if (line.startsWith("-") && !line.startsWith("---")) del++;
  }
  return { add, del };
}

/**
 * MeyReviewPanel — changed-files list (with derived +/- counts) over
 * a unified-diff viewer (MeyDiffView). The review tab of an agent
 * session, generic over any {file, patch} source.
 */
export function MeyReviewPanel(props: MeyReviewPanelProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyReviewPanel");
  const Impl = resolveMeyComponent<MeyReviewPanelImplProps>(element, "MeyReviewPanel", MeyReviewPanelImpl);
  return <Impl {...props} element={element} />;
}

function MeyReviewPanelImpl({ element, files, title = "Review", emptyText, onClose, className, style, ...rest }: MeyReviewPanelImplProps) {
  const theme = useMeyElementTheme(element);
  const [selected, setSelected] = useState<string | null>(null);
  const current = files.find((f) => f.file === selected) ?? files[0];

  return (
    <div
      {...rest}
      className={["mey-context-panel", className].filter(Boolean).join(" ")}
      style={{ ...theme.vars, ...style }}
      data-mey-chat
      data-element={element}
    >
      <div className="mey-context-panel__head">
        <span className="mey-context-panel__tab">
          {title}
          {onClose && (
            <button type="button" className="mey-context-panel__close" aria-label="Close panel" onClick={onClose}>×</button>
          )}
        </span>
        {files.length > 0 && <span className="mey-context-panel__count">{files.length} {files.length === 1 ? "file" : "files"}</span>}
      </div>
      <div className="mey-context-panel__body">
        {files.length === 0 ? (
          <p className="mey-context-panel__empty">{emptyText ?? "No changes recorded yet."}</p>
        ) : (
          <>
            <div className="mey-review-panel__files">
              {files.map((f) => {
                const c = diffCounts(f.patch);
                return (
                  <button
                    key={f.file}
                    type="button"
                    className={["mey-review-panel__file", current?.file === f.file ? "is-active" : ""].filter(Boolean).join(" ")}
                    aria-pressed={current?.file === f.file}
                    onClick={() => setSelected(f.file)}
                  >
                    <span className="mey-review-panel__file-name">{f.file}</span>
                    <span className="mey-review-panel__add">+{c.add}</span>
                    <span className="mey-review-panel__del">−{c.del}</span>
                  </button>
                );
              })}
            </div>
            {current && <MeyDiffView element={element} title={current.file} diff={current.patch ?? ""} />}
          </>
        )}
      </div>
    </div>
  );
}
