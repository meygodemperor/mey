"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import {
  MeyActionButton,
  MeyButton,
  MeyComposer,
  MeyBugTicket,
  type MeyBugTicketEnvironment,
  type MeyBugTicketHistoryEntry,
  type MeyBugTicketStatus,
  type MeyBugTicketSubagent,
  MeyMasterDetailLayout,
  MeyMessageBubble,
  MeyMiniMandala,
  type MeyGatewayElement,
  MeyPermissionCard,
  MeyActionCard,
  MeyToolCallCard,
} from "@meymatrix/ui";
import NavToolbarActions from "@/lib/nav-toolbar";

/**
 * The MeyAvatar AI stage — an agent app, not a form. Two panes like the
 * OpenCode iOS app: a sessions list and the conversation, side by side on
 * wide screens, one at a time on mobile. Sessions live on the always-on
 * primary; this stage only ever talks to `/api/ai/*`. No page furniture —
 * the header carries the session title and the actions that matter.
 */

interface MeyAiSessionItem {
  id: string;
  title: string;
  updated: number;
  directory: string;
}

interface MeyAiStatus {
  primary: { configured: boolean; reachable: boolean };
  laptop: { configured: boolean; reachable: boolean };
}

interface MeyAiPart {
  type: string;
  text: string;
  name: string;
  status: string;
  input: string;
  output: string;
  textOut: string;
  /** Full delegate-result JSON text (untruncated) when this part carries one. */
  delegateJson: string;
  images: string[];
}

/** Plain text entries inside a tool part's content (the readable result). */
function meyAiCollectPartText(content: unknown, limit = 600): string {
  const texts: string[] = [];
  const visit = (value: unknown, depth: number): void => {
    if (depth > 5 || !value || typeof value !== "object") return;
    if (Array.isArray(value)) {
      value.forEach((entry) => visit(entry, depth + 1));
      return;
    }
    const row = meyAiRecord(value);
    if (row.type === "text" && typeof row.text === "string") texts.push(row.text);
    Object.values(row).forEach((entry) => visit(entry, depth + 1));
  };
  visit(content, 0);
  return meyAiTruncate(texts.join("\n"), limit);
}

/** Image references inside a tool part's content, as laptop-blob URLs. */
function meyAiCollectPartImages(content: unknown): string[] {
  const found: string[] = [];
  const visit = (value: unknown, depth: number): void => {
    if (depth > 6 || !value || typeof value !== "object" || found.length >= 4) return;
    if (Array.isArray(value)) {
      value.forEach((entry) => visit(entry, depth + 1));
      return;
    }
    const row = meyAiRecord(value);
    const mime = meyAiString(row.mimeType) || meyAiString(row.mediaType) || meyAiString(row.mime);
    const data = meyAiString(row.data);
    const uri = meyAiString(row.uri);
    if (uri.startsWith("data:image/")) {
      if (!found.includes(uri)) found.push(uri);
      return;
    }
    if (mime.startsWith("image/") && data.startsWith("data:image/")) {
      if (!found.includes(data)) found.push(data);
      return;
    }
    if (mime.startsWith("image/") && data && !data.startsWith("data:") && data.length > 100) {
      const src = `data:${mime};base64,${data}`;
      if (!found.includes(src)) found.push(src);
      return;
    }
    const fname = meyAiString(row.filename) || meyAiString(row.name);
    if (mime.startsWith("image/") || /\.(png|jpe?g|webp|gif)$/i.test(fname)) {
      const id = [row.blobId, row.blobID, row.blob_id, row.hash, row.id].find(
        (c): c is string => typeof c === "string" && /^[A-Za-z0-9_-]{4,}$/.test(c),
      );
      if (id) {
        const src = `/api/ai/laptop-blob/${id}`;
        if (!found.includes(src)) found.push(src);
      }
    }
    Object.values(row).forEach((entry) => visit(entry, depth + 1));
  };
  visit(content, 0);
  return found;
}

interface MeyAiMessage {
  id: string;
  type: string;
  text: string;
  parts: MeyAiPart[];
}

interface MeyAiPermission {
  id: string;
  sessionID: string;
  label: string;
  detail: string;
}

interface MeyAiToolRef {
  messageID: string;
  part: MeyAiPart;
  index: number;
}

/** Render units: consecutive tool calls collapse into one summary row. */
type MeyAiUnit =
  | { kind: "user"; message: MeyAiMessage }
  | { kind: "assistant"; message: MeyAiMessage }
  | { kind: "tools"; refs: MeyAiToolRef[] }
  | { kind: "ticket"; ticket: MeyAiBugTicketData };

type MeyAiRecord = Record<string, unknown>;

function meyAiRecord(value: unknown): MeyAiRecord {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as MeyAiRecord) : {};
}

function meyAiString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function meyAiTruncate(text: string, limit: number): string {
  return text.length > limit ? `${text.slice(0, limit)}…` : text;
}

async function meyAiFetchJson(path: string, init?: RequestInit): Promise<unknown> {
  const response = await fetch(path, { ...init, headers: { "content-type": "application/json", ...(init?.headers ?? {}) } });
  const body = (await response.json().catch(() => ({}))) as unknown;
  if (!response.ok) {
    const message = meyAiString(meyAiRecord(body).error);
    throw new Error(message || `Request failed (${response.status}).`);
  }
  return body;
}

function meyAiParseMessages(raw: unknown): MeyAiMessage[] {
  const data = meyAiRecord(raw).data;
  if (!Array.isArray(data)) return [];
  return data.flatMap((item) => {
    const message = meyAiRecord(item);
    const id = meyAiString(message.id);
    const type = meyAiString(message.type) || "assistant";
    /* Transcript shows the conversation only — system instructions,
       synthetic/system/skill entries and switch notices stay out. */
    if (!id || (type !== "user" && type !== "assistant")) return [];
    const parts: MeyAiPart[] = [];
    const content = Array.isArray(message.content) ? message.content : [];
    for (const entry of content) {
      const part = meyAiRecord(entry);
      const state = meyAiRecord(part.state);
      parts.push({
        type: meyAiString(part.type) || "text",
        text: meyAiString(part.text),
        name: meyAiString(part.name),
        status: meyAiString(state.status),
        input: state.input === undefined ? "" : meyAiTruncate(JSON.stringify(state.input), 240),
        output: state.content === undefined ? "" : meyAiTruncate(JSON.stringify(state.content), 3000),
        textOut: meyAiCollectPartText(state.content),
        delegateJson: meyAiCollectPartText(state.content, 400_000).includes("laptopSessionID")
          ? meyAiCollectPartText(state.content, 400_000)
          : "",
        images: meyAiCollectPartImages(state.content),
      });
    }
    return [{ id, type, text: meyAiString(message.text), parts }];
  });
}

function meyAiParsePermissions(raw: unknown, activeSession: string): MeyAiPermission[] {
  const list = meyAiRecord(raw).permissions;
  if (!Array.isArray(list)) return [];
  return list.flatMap((item) => {
    const permission = meyAiRecord(item);
    const id = meyAiString(permission.id) || meyAiString(permission.requestID);
    if (!id) return [];
    const sessionID = meyAiString(permission.sessionID) || activeSession;
    const label =
      meyAiString(permission.tool) ||
      meyAiString(permission.action) ||
      meyAiString(permission.permission) ||
      "Permission requested";
    return [{ id, sessionID, label, detail: meyAiTruncate(JSON.stringify(permission), 300) }];
  });
}

/** One field out of a tool call's JSON input, for friendly subagent cards. */
function meyAiInputField(input: string, field: string): string {
  try {
    const parsed = meyAiRecord(JSON.parse(input) as unknown);
    return meyAiString(parsed[field]);
  } catch {
    return "";
  }
}

/** Inline markdown (code spans, bold, italic, links) as React nodes — no HTML injection. */
function MeyAiInline({ text }: { text: string }) {
  const nodes: React.ReactNode[] = [];
  const pattern = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\*[^*\n]+\*)|(\[([^\]]+)\]\((https?:[^)\s]+)\))/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let key = 0;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    const [whole, code, bold, italic, link, linkText, href] = match;
    if (code) nodes.push(<code key={key++} className="rounded bg-current/10 px-1 py-0.5 font-mono text-[0.85em]">{code.slice(1, -1)}</code>);
    else if (bold) nodes.push(<strong key={key++}>{bold.slice(2, -2)}</strong>);
    else if (italic) nodes.push(<em key={key++}>{italic.slice(1, -1)}</em>);
    else if (link) nodes.push(<a key={key++} href={href} target="_blank" rel="noreferrer" className="underline underline-offset-2">{linkText}</a>);
    else nodes.push(whole);
    last = match.index + whole.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return <>{nodes}</>;
}

interface MeyAiMandalaData {
  origin: "sun" | "lightning" | "way";
  title?: string;
  items: Array<{ element: MeyGatewayElement; tag?: string }>;
}

const MEY_GATEWAY_EYES = new Set([
  "wheel", "fire", "air", "earth", "water", "cross", "sky", "sun", "lightning", "abyss", "shadow", "tree",
]);

function meyAiMandalaFromValue(value: unknown): MeyAiMandalaData[] {
  if (typeof value === "string") {
    const parsed = meyAiParseLoose(value);
    return parsed !== null ? meyAiMandalaFromValue(parsed) : [];
  }
  if (Array.isArray(value)) return value.flatMap((entry) => meyAiMandalaFromValue(entry));
  const row = meyAiRecord(value);
  const words = meyAiRecord(row.words);
  const hasWords = Object.keys(words).length > 0;
  const rawItems = Array.isArray(row.items) ? row.items : [];
  if (!hasWords && rawItems.length === 0) return [];
  const items: MeyAiMandalaData["items"] = [];
  for (const eye of MEY_GATEWAY_EYES) {
    const word = meyAiString(words[eye]);
    if (word) items.push({ element: eye as MeyGatewayElement, tag: word });
  }
  for (const entry of rawItems) {
    const item = meyAiRecord(entry);
    const eye = meyAiString(item.element);
    if (!MEY_GATEWAY_EYES.has(eye)) continue;
    const tag = meyAiString(item.tag) || meyAiString(item.word) || meyAiString(item.text);
    if (tag && !items.some((existing) => existing.element === eye)) {
      items.push({ element: eye as MeyGatewayElement, tag });
    }
  }
  if (items.length === 0) return [];
  const originRaw = meyAiString(row.origin) || meyAiString(row.type);
  const origin = originRaw === "lightning" || originRaw === "way" ? originRaw : "sun";
  const title = meyAiString(row.title) || undefined;
  return [{ origin, title, items }];
}

function meyAiMandalaFromOutput(output: string): MeyAiMandalaData[] {
  if (!output || !output.includes("words")) return [];
  try {
    return meyAiMandalaFromValue(JSON.parse(output) as unknown).slice(0, 6);
  } catch {
    return [];
  }
}

interface MeyAiBugTicketData {
  id: string;
  title: string;
  details?: string;
  status?: MeyBugTicketStatus;
  environment?: MeyBugTicketEnvironment | null;
  phase?: string;
  note?: string;
  history?: MeyBugTicketHistoryEntry[];
  subagent?: MeyBugTicketSubagent | null;
}

function meyAiParseBugTicket(body: string): MeyAiBugTicketData | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(body) as unknown;
  } catch {
    return null;
  }
  const row = meyAiRecord(parsed);
  const id = meyAiString(row.id);
  const title = meyAiString(row.title);
  if (!id || !title) return null;
  const statusRaw = meyAiString(row.status);
  const envRaw = meyAiString(row.environment);
  const sub = meyAiRecord(row.subagent);
  const historyRaw = Array.isArray(row.history) ? row.history : [];
  return {
    id,
    title,
    details: meyAiString(row.details) || undefined,
    status: statusRaw === "completed" || statusRaw === "not_yet_completed" ? statusRaw : undefined,
    environment: envRaw === "dev" || envRaw === "production" ? envRaw : null,
    phase: meyAiString(row.phase) || undefined,
    note: meyAiString(row.note) || undefined,
    history: historyRaw.flatMap((entry) => {
      const h = meyAiRecord(entry);
      const text = meyAiString(h.text);
      return text ? [{ text, status: meyAiString(h.status) as MeyBugTicketStatus, environment: (meyAiString(h.environment) as MeyBugTicketEnvironment) || null, at: meyAiString(h.at) || undefined }] : [];
    }),
    subagent: Object.keys(sub).length
      ? {
          label: meyAiString(sub.label) || undefined,
          task: meyAiString(sub.task) || undefined,
          status: meyAiString(sub.status) || undefined,
          result: meyAiString(sub.result) || undefined,
          sessionID: meyAiString(sub.sessionID) || undefined,
          images: (Array.isArray(sub.images) ? sub.images : []).flatMap((entry) => {
            const im = meyAiRecord(entry);
            const src = meyAiString(im.src);
            return src && (src.startsWith("/") || src.startsWith("http") || src.startsWith("data:image/"))
              ? [{ src, caption: meyAiString(im.caption) || undefined }]
              : [];
          }),
        }
      : null,
  };
}

/** Later fences for the same ticket fold into the first rendering. */
function meyAiMergeBugTicket(base: MeyAiBugTicketData, next: MeyAiBugTicketData): MeyAiBugTicketData {
  const history = [...(base.history ?? [])];
  for (const entry of next.history ?? []) {
    if (!history.some((h) => h.text === entry.text && h.status === entry.status && h.environment === entry.environment)) {
      history.push(entry);
    }
  }
  return {
    ...base,
    ...Object.fromEntries(Object.entries(next).filter(([, v]) => v !== undefined && v !== null)),
    id: base.id,
    history: history.length ? history : undefined,
    subagent: next.subagent ? { ...(base.subagent ?? {}), ...next.subagent } : base.subagent,
  };
}

function meyAiBugTicketFromOutput(output: string): MeyAiBugTicketData[] {
  if (!output || !output.includes("bug-")) return [];
  const found = new Map<string, MeyAiBugTicketData>();
  const visit = (value: unknown, depth: number): void => {
    if (depth > 4) return;
    if (typeof value === "string") {
      const parsed = meyAiParseLoose(value);
      if (parsed !== null) visit(parsed, depth + 1);
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((entry) => visit(entry, depth + 1));
      return;
    }
    const row = meyAiRecord(value);
    const id = meyAiString(row.id);
    if (id.startsWith("bug-") && meyAiString(row.title)) {
      found.set(id, meyAiParseBugTicket(JSON.stringify(row)) ?? { id, title: meyAiString(row.title) });
      return;
    }
    Object.values(row).forEach((entry) => visit(entry, depth + 1));
  };
  try {
    visit(JSON.parse(output) as unknown, 0);
  } catch {
    return [];
  }
  return [...found.values()].slice(0, 6);
}

/** Loose JSON extraction: tool outputs wrap payloads in prose/fences, so a
 *  strict parse of the whole text fails — try the balanced object span. */
function meyAiParseLoose(text: string): unknown {
  const candidates = [text];
  const firstBrace = text.indexOf("{");
  const lastBrace = text.lastIndexOf("}");
  if (firstBrace >= 0 && lastBrace > firstBrace) candidates.push(text.slice(firstBrace, lastBrace + 1));
  const firstBracket = text.indexOf("[");
  const lastBracket = text.lastIndexOf("]");
  if (firstBracket >= 0 && lastBracket > firstBracket) candidates.push(text.slice(firstBracket, lastBracket + 1));
  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate) as unknown;
    } catch {
      /* try next candidate */
    }
  }
  return null;
}

/** Screenshot blobs from a delegate result — rendered only inside the
 *  expanded subagent/tool area, never in the main chat body. */
function meyAiDelegateImagesFromOutput(output: string): Array<{ src: string; caption?: string }> {
  if (!output || (!output.includes("blobID") && !output.includes("blobId"))) return [];
  const found = new Map<string, string | undefined>();
  const visit = (value: unknown, depth: number): void => {
    if (depth > 5) return;
    if (typeof value === "string") {
      const parsed = meyAiParseLoose(value);
      if (parsed !== null) visit(parsed, depth + 1);
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((entry) => visit(entry, depth + 1));
      return;
    }
    const row = meyAiRecord(value);
    if (Array.isArray(row.images)) {
      for (const entry of row.images) {
        const im = meyAiRecord(entry);
        const blobID = meyAiString(im.blobID) || meyAiString(im.blobId);
        const src = meyAiString(im.src);
        if (blobID) found.set(`/api/ai/laptop-blob/${blobID}`, meyAiString(im.caption) || undefined);
        else if (src.startsWith("/") || src.startsWith("data:image/")) found.set(src, meyAiString(im.caption) || undefined);
      }
    }
    Object.values(row).forEach((entry) => visit(entry, depth + 1));
  };
  try {
    visit(JSON.parse(output) as unknown, 0);
  } catch {
    return [];
  }
  return [...found.entries()].slice(0, 4).map(([src, caption]) => ({ src, caption }));
}

/** Delegate result (laptop session id + summary + screenshot blobs) from a tool output. */
function meyAiDelegateResultFromOutput(
  output: string,
): { laptopSessionID: string; summary: string; timedOut?: boolean; images: Array<{ src: string; caption?: string }> } | null {
  if (!output || !output.includes("laptopSessionID")) return null;
  let found: ReturnType<typeof meyAiDelegateResultFromOutput> = null;
  const visit = (value: unknown, depth: number): void => {
    if (found || depth > 5) return;
    if (typeof value === "string") {
      const parsed = meyAiParseLoose(value);
      if (parsed !== null) visit(parsed, depth + 1);
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((entry) => visit(entry, depth + 1));
      return;
    }
    const row = meyAiRecord(value);
    const sessionID = meyAiString(row.laptopSessionID);
    if (sessionID) {
      const images = (Array.isArray(row.images) ? row.images : []).flatMap((entry) => {
        const im = meyAiRecord(entry);
        const blobID = meyAiString(im.blobID) || meyAiString(im.blobId);
        const src = meyAiString(im.src);
        if (blobID) return [{ src: `/api/ai/laptop-blob/${blobID}`, caption: meyAiString(im.caption) || undefined }];
        return src.startsWith("/") || src.startsWith("data:image/") ? [{ src, caption: meyAiString(im.caption) || undefined }] : [];
      });
      found = { laptopSessionID: sessionID, summary: meyAiString(row.summary), timedOut: row.timedOut === true, images };
      return;
    }
    Object.values(row).forEach((entry) => visit(entry, depth + 1));
  };
  try {
    visit(JSON.parse(output) as unknown, 0);
  } catch {
    return null;
  }
  return found;
}

/**
 * Streaming-safe markdown for assistant turns: paragraphs, lists,
 * headings, blockquotes, code fences — and ```mey-mandala fences, which
 * render as mini mandalas instead of code.
 */
function MeyAiMarkdown({
  text,
  renderTicket,
}: {
  text: string;
  renderTicket?: (id: string, occurrence: number) => React.ReactNode;
}) {
  const blocks: React.ReactNode[] = [];
  const lines = text.split("\n");
  let para: string[] = [];
  let list: string[] = [];
  let quote: string[] = [];
  let code: string[] | null = null;
  let codeLang = "";
  let key = 0;
  const blockGap = () => ({ marginTop: blocks.length ? "1.1rem" : 0 });
  const flushPara = () => {
    if (para.length) blocks.push(<p key={key++} className="whitespace-pre-wrap" style={blockGap()}><MeyAiInline text={para.join("\n")} /></p>);
    para = [];
  };
  const flushQuote = () => {
    if (quote.length) {
      const lines = quote;
      blocks.push(
        <blockquote
          key={key++}
          style={{
            marginTop: blocks.length ? "1.1rem" : 0,
            paddingLeft: "0.35rem",
            fontStyle: "italic",
            opacity: 0.92,
            whiteSpace: "pre-wrap",
          }}
        >
          <MeyAiInline text={lines.join("\n")} />
        </blockquote>,
      );
    }
    quote = [];
  };
  const flushList = () => {
    if (list.length) {
      const items = list;
      blocks.push(
        <ul key={key++} className="list-disc pl-6" style={blockGap()}>
          {items.map((item, i) => (<li key={i} style={{ marginTop: i ? "0.4rem" : 0 }}><MeyAiInline text={item} /></li>))}
        </ul>,
      );
    }
    list = [];
  };
  for (const line of lines) {
    if (line.trim().startsWith("```")) {
      if (code) {
        const body = code.join("\n");
        const mandala = codeLang === "mey-mandala" ? meyAiMandalaFromValue(body)[0] : undefined;
        if (mandala) {
          blocks.push(
            <div key={key++} style={blockGap()}>
              <MeyMiniMandala element="sun" origin={mandala.origin} title={mandala.title} items={mandala.items} />
            </div>,
          );
        } else {
          blocks.push(<pre key={key++} className="overflow-x-auto rounded-xl border border-current/20 p-4 font-mono text-xs" style={blockGap()}>{body}</pre>);
        }
        code = null;
        codeLang = "";
      } else { flushPara(); flushList(); flushQuote(); code = []; codeLang = line.trim().slice(3).trim().toLowerCase(); }
      continue;
    }
    if (code) { code.push(line); continue; }
    const ticketMark = line.match(/^\s*@@MEY_BUG_TICKET:([^:]+):(\d+)@@\s*$/);
    if (ticketMark) {
      flushPara(); flushList(); flushQuote();
      const node = renderTicket?.(decodeURIComponent(ticketMark[1]), Number(ticketMark[2]));
      if (node) blocks.push(<div key={key++} style={blockGap()}>{node}</div>);
      continue;
    }
    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      flushPara(); flushList(); flushQuote();
      const headingSize = ["1.5em", "1.35em", "1.2em", "1.08em", "1em", "0.95em"][Math.min(heading[1].length, 6) - 1];
      blocks.push(<p key={key++} className="font-heading font-bold" style={{ marginTop: blocks.length ? "1.4rem" : 0, fontSize: headingSize }}>{heading[2]}</p>);
      continue;
    }
    const quoted = line.match(/^\s*>\s?(.*)$/);
    if (quoted) {
      flushPara(); flushList();
      /* A blank quote line ends the paragraph — each becomes its own block
         with proper spacing instead of one collapsed flow. */
      if (quoted[1].trim() === "") flushQuote();
      else quote.push(quoted[1]);
      continue;
    }
    const item = line.match(/^[-*]\s+(.*)$/);
    if (item) { flushPara(); flushQuote(); list.push(item[1]); continue; }
    if (!line.trim()) { flushPara(); flushList(); flushQuote(); continue; }
    flushList();
    flushQuote();
    para.push(line);
  }
  if (code && codeLang !== "mey-mandala" && codeLang !== "mey-bug-ticket") blocks.push(<pre key={key++} className="overflow-x-auto rounded-xl border border-current/20 p-4 font-mono text-xs" style={blockGap()}>{code.join("\n")}</pre>);
  flushPara();
  flushList();
  flushQuote();
  return <div>{blocks}</div>;
}

function meyAiRelativeTime(updated: number): string {
  if (!updated) return "";
  const seconds = Math.max(0, Math.floor((Date.now() - updated) / 1000));
  const format = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  if (seconds < 60) return format.format(-seconds, "second");
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return format.format(-minutes, "minute");
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return format.format(-hours, "hour");
  return format.format(-Math.floor(hours / 24), "day");
}

interface MeySpeechRecognitionAlternative {
  transcript: string;
}
interface MeySpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<MeySpeechRecognitionAlternative> & { isFinal?: boolean }>;
}
interface MeySpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: MeySpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

/* Dictation rides the kit mic action button in the composer. */

/* Bug reporting rides the kit action button (pencil mark) in the header. */

/* Delete affordance lives in the session MeyActionCard's actions slot. */

/* Standard master-detail geometry (same as journal/mandala): panes
 * bleed under the nav chrome, scroll independently, capped width. */
const HEIGHT_STYLE = {
  ["--mey-master-detail-height"]: "calc(100dvh - var(--mey-wallpaper-inset, 0px))",
  ["--mey-master-detail-pad-top"]: "8.75rem",
  ["--mey-master-detail-max"]: "77.5rem",
} as CSSProperties;

export default function MeyAiStage() {
  const [status, setStatus] = useState<MeyAiStatus | null>(null);
  const [sessions, setSessions] = useState<MeyAiSessionItem[]>([]);
  const [activeID, setActiveID] = useState("");
  const [view, setView] = useState<"sessions" | "chat">("sessions");
  // New session rides the V2 toolbar — hidden only on the mobile chat
  // view, where the composer owns the bottom (the old FAB rule).
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639.5px)");
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  const [messages, setMessages] = useState<MeyAiMessage[]>([]);
  const [permissions, setPermissions] = useState<MeyAiPermission[]>([]);
  const [composer, setComposer] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [listening, setListening] = useState(false);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [dictationOK, setDictationOK] = useState(false);
  const [confirmDeleteID, setConfirmDeleteID] = useState("");
  const [streamed, setStreamed] = useState<Record<string, string>>({});
  const [subagentView, setSubagentView] = useState<{ sessionID: string; label: string } | null>(null);
  const [subMessages, setSubMessages] = useState<MeyAiMessage[]>([]);
  const [subComposer, setSubComposer] = useState("");
  const [subBusy, setSubBusy] = useState(false);
  const subScrollRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<MeySpeechRecognitionLike | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const stablePollsRef = useRef(0);
  const refetchTimerRef = useRef<number | null>(null);
  const messagesRef = useRef<HTMLDivElement | null>(null);
  const composerRef = useRef<HTMLTextAreaElement | null>(null);

  const loadSessions = useCallback(async (): Promise<MeyAiSessionItem[]> => {
    const raw = await meyAiFetchJson("/api/ai/sessions");
    const list = meyAiRecord(raw).sessions;
    const items = Array.isArray(list)
      ? list.flatMap((item) => {
          const session = meyAiRecord(item);
          const id = meyAiString(session.id);
          return id
            ? [{
                id,
                title: meyAiString(session.title) || "Untitled session",
                updated: typeof session.updated === "number" ? session.updated : 0,
                directory: meyAiString(session.directory),
              }]
            : [];
        })
      : [];
    setSessions(items);
    return items;
  }, []);

  const loadMessages = useCallback(async (sessionID: string) => {
    const raw = await meyAiFetchJson(`/api/ai/sessions/${encodeURIComponent(sessionID)}/messages`);
    setMessages(meyAiParseMessages(raw));
  }, []);

  const loadPermissions = useCallback(async (sessionID: string) => {
    try {
      const raw = await meyAiFetchJson("/api/ai/permissions");
      setPermissions(meyAiParsePermissions(raw, sessionID));
    } catch {
      setPermissions([]);
    }
  }, []);

  const boot = useCallback(async () => {
    setError("");
    try {
      const next = (await meyAiFetchJson("/api/ai/status")) as MeyAiStatus;
      setStatus(next);
      if (!next.primary.reachable) return;
      const items = await loadSessions();
      if (items.length === 0) return;
      const remembered = window.localStorage.getItem("meyavatar-ai-session") ?? "";
      const chosen = items.find((item) => item.id === remembered);
      if (chosen) {
        setActiveID(chosen.id);
        setView("chat");
        await loadMessages(chosen.id);
        await loadPermissions(chosen.id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "The AI stage could not load.");
    }
  }, [loadMessages, loadPermissions, loadSessions]);

  useEffect(() => {
    void boot();
  }, [boot]);

  useEffect(() => {
    if (activeID) window.localStorage.setItem("meyavatar-ai-session", activeID);
  }, [activeID]);

  /* Stick to the bottom by scrolling the list itself — never the page. */
  useEffect(() => {
    const el = messagesRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, view]);


  /* Chat is an app screen: the message list is the only scroller. Locking
     the body stops a touch-drag on the composer from shifting the whole
     page (header off-screen, gap above the dock). */
  useEffect(() => {
    if (view !== "chat") return;
    const root = document.documentElement;
    const prevRoot = root.style.overflowY;
    const prevBody = document.body.style.overflowY;
    root.style.overflowY = "hidden";
    document.body.style.overflowY = "hidden";
    return () => {
      root.style.overflowY = prevRoot;
      document.body.style.overflowY = prevBody;
    };
  }, [view]);

  useEffect(() => {
    if (!busy || !activeID) return;
    stablePollsRef.current = 0;
    const tick = window.setInterval(async () => {
      try {
        const raw = await meyAiFetchJson(`/api/ai/sessions/${encodeURIComponent(activeID)}/messages`);
        const next = meyAiParseMessages(raw);
        setMessages((prev) => {
          if (next.length === prev.length) stablePollsRef.current += 1;
          else stablePollsRef.current = 0;
          return next.length >= prev.length ? next : prev;
        });
        if (stablePollsRef.current >= 2) {
          setBusy(false);
          setStreamed({});
          void loadSessions();
        }
      } catch {
        /* transient — next tick retries */
      }
    }, 1200);
    return () => window.clearInterval(tick);
  }, [activeID, busy, loadSessions]);

  useEffect(() => {
    if (!activeID) return;
    const tick = window.setInterval(() => void loadPermissions(activeID), 5000);
    return () => window.clearInterval(tick);
  }, [activeID, loadPermissions]);

  /*
   * Live events: text/reasoning deltas stream straight into the transcript
   * (keyed by assistant message + part ordinal); every other event means
   * "refetch the active session soon" so tool cards and steps land as they
   * happen. Step end clears the buffers once the fetched copy catches up.
   */
  useEffect(() => {
    if (!activeID || !status?.primary.reachable) return;
    const source = new EventSource("/api/ai/events");
    source.onmessage = (event) => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(String(event.data)) as unknown;
      } catch {
        return;
      }
      const envelope = meyAiRecord(parsed);
      const data = meyAiRecord(envelope.data);
      if (meyAiString(data.sessionID) !== activeID) return;
      const type = meyAiString(envelope.type);
      if (type === "session.text.delta" || type === "session.reasoning.delta") {
        const messageID = meyAiString(data.assistantMessageID);
        const ordinal = typeof data.ordinal === "number" ? data.ordinal : 0;
        const delta = meyAiString(data.delta);
        if (messageID && delta) {
          const key = `${messageID}:${ordinal}`;
          setStreamed((prev) => ({ ...prev, [key]: `${prev[key] ?? ""}${delta}` }));
        }
        return;
      }
      if (refetchTimerRef.current) window.clearTimeout(refetchTimerRef.current);
      refetchTimerRef.current = window.setTimeout(() => void loadMessages(activeID), 300);
      if (type === "session.step.ended" || type === "session.execution.succeeded" || type === "session.idle") {
        setStreamed({});
      }
    };
    return () => {
      source.close();
      if (refetchTimerRef.current) window.clearTimeout(refetchTimerRef.current);
    };
  }, [activeID, loadMessages, status?.primary.reachable]);

  useEffect(() => {
    const nav = window.navigator as Navigator & {
      SpeechRecognition?: new () => MeySpeechRecognitionLike;
      webkitSpeechRecognition?: new () => MeySpeechRecognitionLike;
    };
    const canRecognize = Boolean(nav.SpeechRecognition ?? nav.webkitSpeechRecognition);
    const canRecord = typeof navigator.mediaDevices?.getUserMedia === "function" && "MediaRecorder" in window;
    setDictationOK(canRecognize || canRecord);
  }, []);

  const loadSubMessages = useCallback(async (sessionID: string) => {
    const raw = await meyAiFetchJson(`/api/ai/laptop-session/${encodeURIComponent(sessionID)}/messages`);
    setSubMessages(meyAiParseMessages(raw));
  }, []);

  const openSubagent = (sessionID: string, label?: string) => {
    setSubagentView({ sessionID, label: label ?? "Subagent" });
    setSubMessages([]);
    void loadSubMessages(sessionID).catch((err) => setError(err instanceof Error ? err.message : "Subagent session could not load."));
  };

  const sendToSubagent = async () => {
    const text = subComposer.trim();
    if (!text || !subagentView || subBusy) return;
    setSubComposer("");
    setSubMessages((prev) => [...prev, { id: `local-sub-${Date.now()}`, type: "user", text, parts: [] }]);
    try {
      await meyAiFetchJson(`/api/ai/laptop-session/${encodeURIComponent(subagentView.sessionID)}/prompt`, {
        method: "POST",
        body: JSON.stringify({ text }),
      });
      setSubBusy(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The subagent could not be messaged.");
    }
  };

  useEffect(() => {
    const el = subScrollRef.current;
    if (el && subagentView) el.scrollTop = el.scrollHeight;
  }, [subMessages, subagentView]);

  useEffect(() => {
    if (!subBusy || !subagentView) return;
    let polls = 0;
    const tick = window.setInterval(() => {
      polls += 1;
      void loadSubMessages(subagentView.sessionID).catch(() => {});
      if (polls >= 24) {
        window.clearInterval(tick);
        setSubBusy(false);
      }
    }, 2500);
    return () => window.clearInterval(tick);
  }, [loadSubMessages, subBusy, subagentView]);

  const selectSession = async (id: string) => {
    setActiveID(id);
    setView("chat");
    setMessages([]);
    setStreamed({});
    setError("");
    try {
      await loadMessages(id);
      await loadPermissions(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "That session could not load.");
    }
  };

  const newSession = async () => {
    setError("");
    try {
      const raw = await meyAiFetchJson("/api/ai/sessions", { method: "POST" });
      const session = meyAiRecord(meyAiRecord(raw).session);
      const id = meyAiString(session.id);
      if (!id) throw new Error("The primary did not return a session id.");
      await loadSessions();
      setActiveID(id);
      setMessages([]);
      setStreamed({});
      setPermissions([]);
      setView("chat");
      composerRef.current?.focus();
    } catch (err) {
      setError(err instanceof Error ? err.message : "A new session could not be created.");
    }
  };

  const deleteSession = async (id: string) => {
    setError("");
    try {
      await meyAiFetchJson(`/api/ai/sessions/${encodeURIComponent(id)}`, { method: "DELETE" });
      setConfirmDeleteID("");
      if (id === activeID) {
        setActiveID("");
        setMessages([]);
        setPermissions([]);
        setView("sessions");
      }
      await loadSessions();
    } catch (err) {
      setError(err instanceof Error ? err.message : "That session could not be deleted.");
    }
  };

  const dispatchPrompt = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || !activeID || busy) return;
    setError("");
    setMessages((prev) => [...prev, { id: `local-${Date.now()}`, type: "user", text, parts: [] }]);
    try {
      await meyAiFetchJson(`/api/ai/sessions/${encodeURIComponent(activeID)}/prompt`, {
        method: "POST",
        body: JSON.stringify({ text }),
      });
      setBusy(true);
      stablePollsRef.current = 0;
    } catch (err) {
      setError(err instanceof Error ? err.message : "The prompt could not be sent.");
    }
  };

  const send = async () => {
    const text = composer.trim();
    if (!text) return;
    setComposer("");
    await dispatchPrompt(text);
  };

  const interrupt = async () => {
    if (!activeID) return;
    try {
      await meyAiFetchJson(`/api/ai/sessions/${encodeURIComponent(activeID)}/interrupt`, { method: "POST" });
      setBusy(false);
      await loadMessages(activeID);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The agent could not be interrupted.");
    }
  };

  const replyPermission = async (permission: MeyAiPermission, decision: "once" | "always" | "reject") => {
    try {
      await meyAiFetchJson(
        `/api/ai/permissions/${encodeURIComponent(permission.sessionID)}/${encodeURIComponent(permission.id)}`,
        { method: "POST", body: JSON.stringify({ decision }) },
      );
      await loadPermissions(activeID);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The reply could not be sent.");
    }
  };



  const toggleDictation = async () => {
    const nav = window.navigator as Navigator & {
      SpeechRecognition?: new () => MeySpeechRecognitionLike;
      webkitSpeechRecognition?: new () => MeySpeechRecognitionLike;
    };
    const Ctor = nav.SpeechRecognition ?? nav.webkitSpeechRecognition;
    if (Ctor && !recording) {
      if (listening) {
        recognitionRef.current?.stop();
        return;
      }
      const recognition = new Ctor();
      recognition.lang = "en";
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.onresult = (event) => {
        let heard = "";
        for (let i = 0; i < event.results.length; i += 1) {
          const result = event.results[i];
          if (result?.[0]) heard += result[0].transcript;
        }
        if (heard) setComposer((prev) => (prev ? `${prev} ${heard}` : heard));
      };
      recognition.onerror = () => setListening(false);
      recognition.onend = () => setListening(false);
      recognitionRef.current = recognition;
      setListening(true);
      recognition.start();
      return;
    }
    if (recording) {
      recorderRef.current?.stop();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      };
      recorder.onstop = async () => {
        setRecording(false);
        streamRef.current?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
        if (blob.size === 0) return;
        setTranscribing(true);
        try {
          const form = new FormData();
          form.append("file", blob, "dictation.webm");
          const response = await fetch("/api/ai/transcribe", { method: "POST", body: form });
          const body = (await response.json().catch(() => ({}))) as { text?: unknown; error?: string };
          if (!response.ok) throw new Error(meyAiString(body.error) || "Transcription failed.");
          const text = meyAiString(body.text).trim();
          if (text) setComposer((prev) => (prev ? `${prev} ${text}` : text));
        } catch (err) {
          setError(err instanceof Error ? err.message : "Transcription failed.");
        } finally {
          setTranscribing(false);
        }
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setError("Microphone access was denied.");
    }
  };

  const primaryReady = Boolean(status?.primary.configured && status?.primary.reachable);
  const activeSession = sessions.find((session) => session.id === activeID);
  const statusDot = !status
    ? "bg-current/30"
    : status.primary.reachable
      ? "bg-emerald-500"
      : status.primary.configured
        ? "bg-amber-500"
        : "bg-red-500";

  /* Streamed parts whose message has not landed in a fetch yet. */
  const knownMessageIDs = new Set(messages.map((message) => message.id));
  const orphanMap = new Map<string, string[]>();
  for (const [key, text] of Object.entries(streamed)) {
    const messageID = key.split(":")[0] ?? "";
    if (messageID && !knownMessageIDs.has(messageID)) {
      orphanMap.set(messageID, [...(orphanMap.get(messageID) ?? []), text]);
    }
  }
  const streamedOrphans = [...orphanMap.entries()];

  /* Bug tickets: fences across the whole transcript merge by id — the
     first occurrence renders the ticket, later ones update it in place. */
  const ticketRegistry = new Map<string, MeyAiBugTicketData>();
  const ticketOccurrences = new Map<string, number>();
  const transformedTexts = new Map<string, string>();
  const shownTextOf = (message: MeyAiMessage, part: MeyAiPart, index: number) => {
    const live = streamed[`${message.id}:${index}`] ?? "";
    return live.length > part.text.length ? live : part.text;
  };
  const extractTickets = (key: string, text: string) => {
    const transformed = text.replace(/```mey-bug-ticket\s*\n([\s\S]*?)```/g, (whole, body: string) => {
      const parsed = meyAiParseBugTicket(body);
      if (!parsed) return whole;
      const occurrence = ticketOccurrences.get(parsed.id) ?? 0;
      ticketOccurrences.set(parsed.id, occurrence + 1);
      const existing = ticketRegistry.get(parsed.id);
      ticketRegistry.set(parsed.id, existing ? meyAiMergeBugTicket(existing, parsed) : parsed);
      return `\n\n@@MEY_BUG_TICKET:${encodeURIComponent(parsed.id)}:${occurrence}@@\n\n`;
    });
    transformedTexts.set(key, transformed);
  };
  for (const message of messages) {
    if (message.type !== "assistant") continue;
    if (message.text) extractTickets(`text:${message.id}`, message.text);
    message.parts.forEach((part, index) => {
      if (part.type !== "tool") extractTickets(`part:${message.id}:${index}`, shownTextOf(message, part, index));
    });
  }
  for (const [messageID, texts] of streamedOrphans) {
    texts.forEach((text, i) => extractTickets(`orphan:${messageID}:${i}`, text));
  }
  /* Tool-result tickets: guarantees a visible ticket even when the agent
     filed/updated via MCP without emitting a fence. Later fences merge
     into the same registry entry and render at their first occurrence. */
  const toolTicketsByMessage = new Map<string, MeyAiBugTicketData[]>();
  const fenceTicketIDs = new Set(ticketRegistry.keys());
  {
    let lastTicketID: string | null = null;
    const attachSubagent = (ticketID: string, subagent: NonNullable<MeyAiBugTicketData["subagent"]>) => {
      const current = ticketRegistry.get(ticketID);
      if (!current) return;
      ticketRegistry.set(ticketID, { ...current, subagent: { ...(current.subagent ?? {}), ...subagent } });
    };
    for (const message of messages) {
      if (message.type !== "assistant") continue;
      const foundHere: MeyAiBugTicketData[] = [];
      for (const part of message.parts) {
        if (part.type !== "tool") continue;
        for (const ticket of meyAiBugTicketFromOutput(part.output)) {
          const existing = ticketRegistry.get(ticket.id);
          ticketRegistry.set(ticket.id, existing ? meyAiMergeBugTicket(existing, ticket) : ticket);
          foundHere.push(ticket);
          lastTicketID = ticket.id;
        }
        const delegate = meyAiDelegateResultFromOutput(part.delegateJson || part.output);
        if (delegate && lastTicketID) {
          attachSubagent(lastTicketID, {
            label: "Laptop subagent",
            status: delegate.timedOut ? "timed out" : "completed",
            result: delegate.summary,
            sessionID: delegate.laptopSessionID,
            images: delegate.images,
          });
        }
      }
      if (foundHere.length) toolTicketsByMessage.set(message.id, foundHere);
    }
  }
  const emittedTicketIDs = new Set<string>();
  const renderTicketData = (ticket: MeyAiBugTicketData) => (
    <MeyBugTicket
      element="sun"
      {...ticket}
      onOpenSubagent={ticket.subagent?.sessionID ? (sessionID) => openSubagent(sessionID, ticket.subagent?.label) : undefined}
    />
  );
  const renderTicket = (ticketID: string, occurrence: number) => {
    if (occurrence > 0) return null;
    const ticket = ticketRegistry.get(ticketID);
    if (!ticket) return null;
    emittedTicketIDs.add(ticketID);
    return (
      <MeyBugTicket
        element="sun"
        {...ticket}
        onOpenSubagent={
          ticket.subagent?.sessionID ? (sessionID) => openSubagent(sessionID, ticket.subagent?.label) : undefined
        }
        onDeploy={
          ticket.status === "completed" && ticket.environment === "dev"
            ? () =>
                void dispatchPrompt(
                  `Please deploy the fix for bug ticket ${ticket.id} ("${ticket.title}") to production, verify it live, then update the same ticket to completed/production. Deploy is manual via this button only — if deploying is not possible from here, say so and leave the ticket at dev.`,
                )
            : undefined
        }
      />
    );
  };

  /* Collapse consecutive tool calls (even across assistant messages) into
     one summary row; a text-bearing turn or a user turn closes the run. */
  const units: MeyAiUnit[] = [];
  let toolRun: Extract<MeyAiUnit, { kind: "tools" }> | null = null;
  for (const message of messages) {
    if (message.type === "user") {
      toolRun = null;
      units.push({ kind: "user", message });
      continue;
    }
    const toolRefs: MeyAiToolRef[] = message.parts.flatMap((part, index) =>
      part.type === "tool" ? [{ messageID: message.id, part, index }] : [],
    );
    const stripped = (s: string) => s.replace(/@@MEY_BUG_TICKET:[^@]+@@/g, "").trim();
    const hasText =
      Boolean(stripped(transformedTexts.get(`text:${message.id}`) ?? message.text ?? "")) ||
      message.parts.some(
        (part, index) =>
          part.type !== "tool" && Boolean(stripped(transformedTexts.get(`part:${message.id}:${index}`) ?? shownTextOf(message, part, index))),
      );
    if (hasText && toolRefs.length === 0) toolRun = null;
    if (hasText) units.push({ kind: "assistant", message });
    if (toolRefs.length) {
      if (!toolRun) {
        toolRun = { kind: "tools", refs: [] };
        units.push(toolRun);
      }
      toolRun.refs.push(...toolRefs);
    }
    /* Tickets filed via MCP without a fence still get their card here. */
    for (const ticket of toolTicketsByMessage.get(message.id) ?? []) {
      if (!fenceTicketIDs.has(ticket.id) && !emittedTicketIDs.has(ticket.id)) {
        units.push({ kind: "ticket", ticket: ticketRegistry.get(ticket.id) ?? ticket });
        emittedTicketIDs.add(ticket.id);
      }
    }
  }

  return (
    <div data-mey-ai-stage className="mx-auto w-full max-w-[77.5rem] overflow-x-clip px-[clamp(1.15rem,4vw,3rem)] pt-3">
      {/* Standard master-detail layout (journal/mandala law): sessions
          list + conversation detail, independent pane scroll on
          desktop, one view at a time on mobile via `view`. */}
      <MeyMasterDetailLayout
        style={HEIGHT_STYLE}
        mobileView={view === "chat" ? "detail" : "list"}
        detailScroll={false}
        listLabel="Sessions"
        detailLabel="Conversation"
        list={
      <section aria-label="Sessions">
        {status && !status.primary.configured && (
          <p className="px-1 py-6 text-sm opacity-70">The primary agent is not configured on the server yet.</p>
        )}
        {status?.primary.configured && !status.primary.reachable && (
          <div className="px-1 py-6">
            <p className="text-sm opacity-70">Primary agent unreachable.</p>
            <MeyButton type="button" variant="secondary" size="sm" className="mt-3" onClick={() => void boot()}>
              Retry
            </MeyButton>
          </div>
        )}
        {primaryReady && sessions.length === 0 && <p className="px-1 py-6 text-sm opacity-70">No sessions yet.</p>}
        <div className="pt-2">
          {sessions.map((session) => (
            <div key={session.id} className="mb-3">
              <MeyActionCard
                element="sun"
                title={session.title}
                kicker={
                  [meyAiRelativeTime(session.updated), session.directory.split("/").filter(Boolean).pop() ?? ""]
                    .filter(Boolean)
                    .join(" · ") || undefined
                }
                selected={session.id === activeID}
                onSelect={() => void selectSession(session.id)}
                actions={
                  confirmDeleteID === session.id ? (
                    <MeyActionButton
                      element="sun"
                      color="cross"
                      icon="trash"
                      label={`Confirm delete ${session.title}`}
                      text="Delete?"
                      size="sm"
                      onClick={() => void deleteSession(session.id)}
                    />
                  ) : (
                    <MeyActionButton
                      element="sun"
                      color="cross"
                      icon="trash"
                      label={`Delete ${session.title}`}
                      size="sm"
                      onClick={() => setConfirmDeleteID(session.id)}
                    />
                  )
                }
              />
            </div>
          ))}
        </div>
      </section>
        }
        detail={
      <section className="relative flex h-[calc(100dvh-5.9rem)] min-w-0 flex-col max-sm:fixed max-sm:inset-x-0 max-sm:bottom-[calc(5.5rem_+_var(--mey-wallpaper-inset,0px))] max-sm:top-3 max-sm:z-30 md:h-full" aria-label="Conversation">
      {subagentView ? (
        <>
          <div className="relative flex items-center gap-2 px-3 py-2 md:px-1">
            <span className="relative z-10">
              <MeyActionButton
                element="sun"
                color="sun"
                icon="arrowLeft"
                label="Back to chat"
                size="md"
                onClick={() => setSubagentView(null)}
              />
            </span>
            <span className="font-heading pointer-events-none absolute inset-x-0 truncate px-14 text-center text-base font-bold tracking-wide">
              {subagentView.label}
            </span>
          </div>
          <div ref={subScrollRef} className="mey-chat-scroll flex min-h-0 flex-1 flex-col space-y-5 overflow-y-auto overscroll-contain px-4 pb-40 pt-6 [scrollbar-width:thin]">
            {subMessages.length === 0 && <p className="py-10 text-center text-sm opacity-60">Loading subagent session…</p>}
            {subMessages.map((message) =>
              message.type === "user" ? (
                <MeyMessageBubble key={message.id} element="sun" voice="user">
                  <p className="whitespace-pre-wrap">{message.text}</p>
                </MeyMessageBubble>
              ) : (
                <div key={message.id} className="space-y-2">
                  {(message.text || message.parts.some((part) => part.type !== "tool")) && (
                    <MeyMessageBubble element="sun" voice="assistant">
                      {message.text && <MeyAiMarkdown text={message.text} />}
                      {message.parts.map((part, index) => {
                        if (part.type === "tool") return null;
                        if (part.type === "reasoning" && part.text) {
                          return (
                            <details key={index} className="text-xs opacity-60">
                              <summary className="cursor-pointer py-1">Reasoning</summary>
                              <p className="whitespace-pre-wrap py-1">{part.text}</p>
                            </details>
                          );
                        }
                        return part.text ? <MeyAiMarkdown key={index} text={part.text} /> : null;
                      })}
                    </MeyMessageBubble>
                  )}
                  {message.parts.map((part, index) =>
                    part.type === "tool" ? (
                      <MeyToolCallCard
                        key={index}
                        element="sun"
                        title={part.name || "tool"}
                        status={part.status || undefined}
                        input={part.input || undefined}
                        result={
                          <>
                            {(part.images.length ? part.textOut : part.output) && (
                              <p className="whitespace-pre-wrap break-words">{part.images.length ? part.textOut : part.output}</p>
                            )}
                            {part.images.map((src, i) => (
                              <img
                                key={i}
                                src={src}
                                alt="Subagent screenshot"
                                className="mt-2 block w-full rounded-xl border border-current/20 object-contain"
                                style={{ maxHeight: "18rem" }}
                              />
                            ))}
                          </>
                        }
                      />
                    ) : null,
                  )}
                </div>
              ),
            )}
            {subBusy && <p className="text-xs opacity-60">Working…</p>}
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[45] px-4 pb-3">
            <MeyComposer
              element="sun"
              className="pointer-events-auto touch-pan-y"
              trailing={
                <button
                  type="button"
                  onClick={() => void sendToSubagent()}
                  disabled={!subComposer.trim() || subBusy}
                  aria-label="Send to subagent"
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-[var(--color-av-ink)] bg-[var(--color-av-accent)] text-white shadow-[2px_2px_0_var(--color-av-ink)] disabled:opacity-40"
                >
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 19V5M6 11l6-6 6 6" />
                  </svg>
                </button>
              }
            >
              <textarea
                value={subComposer}
                onChange={(event) => setSubComposer(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void sendToSubagent();
                  }
                }}
                rows={1}
                aria-label="Message the subagent"
                placeholder="Message the subagent…"
                className="max-h-36 min-h-10 min-w-0 flex-1 resize-none overflow-y-auto bg-transparent px-2 py-2 text-base outline-none"
                style={{ outline: "none", height: "100%", paddingTop: "0.3rem", paddingBottom: "0.3rem" }}
              />
            </MeyComposer>
          </div>
        </>
      ) : (
        <>
        <div className="relative flex items-center gap-2 px-3 py-2 md:px-1">
          <span className="relative z-10 md:hidden">
            <MeyActionButton element="sun" color="sun" icon="arrowLeft" label="All sessions" size="md" onClick={() => setView("sessions")} />
          </span>
          <span className="font-heading pointer-events-none absolute inset-x-0 truncate px-14 text-center text-base font-bold tracking-wide">{activeSession?.title ?? "MeyAvatar AI"}</span>
          <span className="relative z-10 ml-auto flex items-center gap-2">
            <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${statusDot}`} title={status?.primary.reachable ? "Primary online" : "Primary offline"} />
          </span>
        </div>

        <div ref={messagesRef} className="mey-chat-scroll flex min-h-0 flex-1 flex-col space-y-5 overflow-y-auto overscroll-contain px-4 pb-40 pt-6 [scrollbar-width:thin]">
          {messages.length === 0 && (
            <p className="py-10 text-center text-sm opacity-60">
              {primaryReady ? (activeID ? "Send a prompt to begin." : "Pick a session, or start a new one.") : "Sessions appear here once the primary is reachable."}
            </p>
          )}
          {units.map((unit, unitIndex) => {
            if (unit.kind === "user") {
              return (
                <MeyMessageBubble key={unit.message.id} element="sun" voice="user">
                  <p className="whitespace-pre-wrap">{unit.message.text}</p>
                </MeyMessageBubble>
              );
            }
            if (unit.kind === "tools") {
              const refs = unit.refs;
              const labelOf = (part: MeyAiPart) => {
                if (part.name === "delegate_to_laptop") return "laptop subagent";
                if (part.name === "task") {
                  const taskType = meyAiInputField(part.input, "subagent_type");
                  return taskType ? `subagent · ${taskType}` : "subagent";
                }
                return part.name || "tool";
              };
              const labels = refs.map((ref) => labelOf(ref.part));
              const allSame = labels.every((label) => label === labels[0]);
              const heading = allSame
                ? refs.length === 1
                  ? labels[0]
                  : `${refs.length} ${labels[0]}s`
                : `${refs.length} tools`;
              const briefOf = (part: MeyAiPart) =>
                part.name === "delegate_to_laptop"
                  ? meyAiInputField(part.input, "task")
                  : part.name === "task"
                    ? meyAiInputField(part.input, "description")
                    : "";
              const brief =
                refs.map((ref) => briefOf(ref.part)).find(Boolean) ||
                (allSame ? "" : [...new Set(labels)].join(" · "));
              const statuses = refs.map((ref) => ref.part.status);
              const status = statuses.some((s) => /run|stream|pend/.test(s))
                ? "running"
                : statuses.every((s) => /complet/.test(s))
                  ? "completed"
                  : statuses.find(Boolean) || undefined;
              return (
                <MeyToolCallCard
                  key={`tools-${unitIndex}`}
                  element="sun"
                  title={heading}
                  status={status}
                  brief={brief || undefined}
                  input={
                    <div className="space-y-3">
                      {refs.flatMap((ref) => meyAiMandalaFromOutput(ref.part.output)).map((mandala, i) => (
                        <MeyMiniMandala
                          key={`output-mandala-${i}`}
                          element="sun"
                          origin={mandala.origin}
                          title={mandala.title}
                          items={mandala.items}
                        />
                      ))}
                      {refs.flatMap((ref) => meyAiDelegateImagesFromOutput(ref.part.delegateJson || ref.part.output)).map((image, i) => (
                        <img
                          key={`delegate-img-${i}`}
                          src={image.src}
                          alt={image.caption ?? "Subagent screenshot"}
                          title={image.caption}
                          className="block w-full rounded-xl border border-current/20 object-contain"
                          style={{ maxHeight: "18rem" }}
                        />
                      ))}
                      {refs.map((ref, i) => (
                        <div key={i}>
                          <p className="font-bold">
                            {labelOf(ref.part)}
                            {ref.part.status ? ` · ${ref.part.status}` : ""}
                          </p>
                          {ref.part.input && <p className="whitespace-pre-wrap break-all">{ref.part.input}</p>}
                          {(ref.part.images.length ? ref.part.textOut : ref.part.output) && (
                            <p className="mt-1 whitespace-pre-wrap break-words">{ref.part.images.length ? ref.part.textOut : ref.part.output}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  }
                />
              );
            }
            if (unit.kind === "ticket") {
              return <div key={`ticket-${unit.ticket.id}`}>{renderTicketData(unit.ticket)}</div>;
            }
            const message = unit.message;
            return (
              <MeyMessageBubble key={message.id} element="sun" voice="assistant">
                {message.text && (
                      <MeyAiMarkdown text={transformedTexts.get(`text:${message.id}`) ?? message.text} renderTicket={renderTicket} />
                    )}
                {message.parts.map((part, index) => {
                  if (part.type === "tool") return null;
                  const liveText = streamed[`${message.id}:${index}`] ?? "";
                  const shownText = liveText.length > part.text.length ? liveText : part.text;
                  if (part.type === "reasoning" && shownText) {
                    return (
                      <details key={index} className="text-xs opacity-60">
                        <summary className="cursor-pointer py-1">Reasoning</summary>
                        <p className="whitespace-pre-wrap py-1">{shownText}</p>
                      </details>
                    );
                  }
                  return shownText ? (
                        <MeyAiMarkdown
                          key={index}
                          text={transformedTexts.get(`part:${message.id}:${index}`) ?? shownText}
                          renderTicket={renderTicket}
                        />
                      ) : null;
                })}
              </MeyMessageBubble>
            );
          })}
          {streamedOrphans.map(([messageID, texts]) => (
            <MeyMessageBubble key={messageID} element="sun" voice="assistant">
              {texts.map((text, index) => (
                <MeyAiMarkdown key={index} text={transformedTexts.get(`orphan:${messageID}:${index}`) ?? text} renderTicket={renderTicket} />
              ))}
            </MeyMessageBubble>
          ))}
          {busy && <p className="text-xs opacity-60">Working…</p>}

        {permissions.length > 0 && (
          <div className="space-y-3 px-1 pb-3">
            {permissions.map((permission) => (
              <MeyPermissionCard
                key={permission.id}
                element="sun"
                label={permission.label}
                detail={permission.detail}
                onDecision={(decision) => void replyPermission(permission, decision)}
              />
            ))}
          </div>
        )}

        {error && (
          <p role="alert" className="px-2 pb-2 text-sm text-red-600">
            {error}
          </p>
        )}

        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[45] px-4 pb-3">
        <MeyComposer
          element="sun"
          className="pointer-events-auto touch-pan-y"
          leading={
            <button
              type="button"
              onClick={() => void toggleDictation()}
              disabled={!dictationOK || transcribing}
              aria-label={recording || listening ? "Stop dictation" : "Dictate"}
              title={dictationOK ? "Dictate" : "Dictation unavailable in this browser"}
              className={`grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-[var(--color-av-ink)] shadow-[2px_2px_0_var(--color-av-ink)] disabled:opacity-40 ${recording || listening ? "animate-pulse bg-red-500 text-white" : "bg-[var(--color-av-paper)] text-[var(--color-av-ink)]"}`}
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden="true">
                <rect x="9" y="3" width="6" height="11" rx="3" />
                <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
              </svg>
            </button>
          }
          trailing={
            busy ? (
              <button
                type="button"
                onClick={() => void interrupt()}
                aria-label="Interrupt"
                className="grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-[var(--color-av-ink)] bg-[var(--color-av-ink)] text-white shadow-[2px_2px_0_var(--color-av-ink)]"
              >
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void send()}
                disabled={!activeID || !composer.trim()}
                aria-label="Send"
                className="grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-[var(--color-av-ink)] bg-[var(--color-av-accent)] text-white shadow-[2px_2px_0_var(--color-av-ink)] disabled:opacity-40"
              >
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 19V5M6 11l6-6 6 6" />
                </svg>
              </button>
            )
          }
        >
          <textarea
            ref={composerRef}
            value={composer}
            onChange={(event) => setComposer(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void send();
              }
            }}
            rows={1}
            aria-label="Prompt the agent"
            placeholder={transcribing ? "Transcribing…" : activeID ? "Message the agent…" : "Start a new session to prompt"}
            className="max-h-36 min-h-10 min-w-0 flex-1 resize-none overflow-y-auto bg-transparent px-2 py-2 text-base outline-none"
            style={{ outline: "none", height: "100%", paddingTop: "0.3rem", paddingBottom: "0.3rem" }}
          />
        </MeyComposer>
        </div>
        </>
      )}
      </section>
        }
      />
      {/* New session rides the V2 toolbar (the FAB rail is deprecated):
          left on desktop, right on mobile; hidden on the mobile chat
          view, where the composer owns the bottom. */}
      {!(view === "chat" && isMobile) && (
        <NavToolbarActions side="left" invertMobile>
          <MeyActionButton element="sun" color="water" icon="plus" label="New session" text="New session" size="sm" disabled={!primaryReady} onClick={() => void newSession()} />
        </NavToolbarActions>
      )}
    </div>
  );
}
