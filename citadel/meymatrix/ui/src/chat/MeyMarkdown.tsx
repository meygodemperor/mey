"use client";

import type { HTMLAttributes, ReactNode } from "react";
import type { MeyElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import "./chat.css";

export interface MeyMarkdownProps extends HTMLAttributes<HTMLDivElement> {
  /** Element brand — voices the plate. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Markdown source (assistant text). Rendered structurally — never raw HTML. */
  text: string;
}

export interface MeyMarkdownImplProps extends MeyMarkdownProps {
  element: MeyElement;
}

/**
 * MeyMarkdown — assistant markdown for transcripts: headings, paragraphs,
 * lists, tables, blockquotes, fenced code, and inline code/bold/italic/
 * links. Parsed to React nodes (no HTML injection); deliberately small —
 * the dialect agent replies actually use.
 */
export function MeyMarkdown(props: MeyMarkdownProps) {
  const element = resolveMeyElement(props.element, useMeyElement(), "MeyMarkdown");
  const Impl = resolveMeyComponent<MeyMarkdownImplProps>(element, "MeyMarkdown", MeyMarkdownImpl);
  return <Impl {...props} element={element} />;
}

function inline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const re = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*\n]+\*|\[[^\]]+\]\([^)\s]+\)|https?:\/\/[^\s)]+)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) nodes.push(text.slice(last, m.index));
    const tok = m[0];
    const key = `${keyPrefix}-${k++}`;
    if (tok.startsWith("`")) nodes.push(<code key={key}>{tok.slice(1, -1)}</code>);
    else if (tok.startsWith("**")) nodes.push(<strong key={key}>{tok.slice(2, -2)}</strong>);
    else if (tok.startsWith("*")) nodes.push(<em key={key}>{tok.slice(1, -1)}</em>);
    else if (tok.startsWith("[")) {
      const mm = tok.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
      if (mm) nodes.push(<a key={key} href={mm[2]} target="_blank" rel="noreferrer">{mm[1]}</a>);
      else nodes.push(tok);
    } else {
      nodes.push(<a key={key} href={tok} target="_blank" rel="noreferrer">{tok}</a>);
    }
    last = m.index + tok.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

function isTableRow(line: string) {
  const t = line.trim();
  return t.startsWith("|") && t.endsWith("|");
}
function tableCells(line: string) {
  return line.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
}

function MeyMarkdownImpl({ element, text, className, style, ...rest }: MeyMarkdownImplProps) {
  const theme = useMeyElementTheme(element);
  const lines = text.split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;
  let key = 0;

  while (i < lines.length) {
    const line = lines[i];
    const fence = line.match(/^```(\S*)\s*$/);
    if (fence) {
      const buf: string[] = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) { buf.push(lines[i]); i++; }
      i++;
      blocks.push(
        <pre key={key++} className="mey-markdown__pre" data-lang={fence[1] || undefined}>
          <code>{buf.join("\n")}</code>
        </pre>,
      );
      continue;
    }
    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      const Tag = (`h${level}`) as "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
      blocks.push(<Tag key={key++}>{inline(heading[2], `h${key}`)}</Tag>);
      i++;
      continue;
    }
    if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) { blocks.push(<hr key={key++} />); i++; continue; }
    if (isTableRow(line) && i + 1 < lines.length && /^\s*\|?[\s:|-]+\|?\s*$/.test(lines[i + 1]) && lines[i + 1].includes("-")) {
      const head = tableCells(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && isTableRow(lines[i])) { rows.push(tableCells(lines[i])); i++; }
      blocks.push(
        <table key={key++} className="mey-markdown__table">
          <thead><tr>{head.map((c, ci) => <th key={ci}>{inline(c, `th${key}-${ci}`)}</th>)}</tr></thead>
          <tbody>{rows.map((r, ri) => <tr key={ri}>{r.map((c, ci) => <td key={ci}>{inline(c, `td${key}-${ri}-${ci}`)}</td>)}</tr>)}</tbody>
        </table>,
      );
      continue;
    }
    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*[-*]\s+/, "")); i++; }
      blocks.push(<ul key={key++}>{items.map((t, ti) => <li key={ti}>{inline(t, `li${key}-${ti}`)}</li>)}</ul>);
      continue;
    }
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*\d+\.\s+/, "")); i++; }
      blocks.push(<ol key={key++}>{items.map((t, ti) => <li key={ti}>{inline(t, `li${key}-${ti}`)}</li>)}</ol>);
      continue;
    }
    if (/^>\s?/.test(line)) {
      const buf: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) { buf.push(lines[i].replace(/^>\s?/, "")); i++; }
      blocks.push(<blockquote key={key++}>{inline(buf.join("\n"), `bq${key}`)}</blockquote>);
      continue;
    }
    if (!line.trim()) { i++; continue; }
    const buf: string[] = [line];
    i++;
    while (i < lines.length && lines[i].trim() && !/^(#{1,6}\s|```|\s*[-*]\s+|\s*\d+\.\s+|>\s?)/.test(lines[i]) && !isTableRow(lines[i])) {
      buf.push(lines[i]);
      i++;
    }
    blocks.push(<p key={key++}>{inline(buf.join("\n"), `p${key}`)}</p>);
  }

  return (
    <div
      {...rest}
      className={["mey-markdown", className].filter(Boolean).join(" ")}
      style={{ ...theme.vars, ...style }}
      data-mey-chat
      data-element={element}
    >
      {blocks}
    </div>
  );
}
