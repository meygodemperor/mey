import Link from "next/link";
import { MeyCard, MeyEye, MeyWordmark } from "@meymatrix/ui";

/** Help page: what MeyPrompt is, how the composer menus work, shortcuts. */
export default function HelpPage() {
  return (
    <div className="oc-scroll">
      <div style={{ maxWidth: 720, margin: "0 auto", padding: "40px 28px 52px", display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <MeyEye element="shadow" size={44} />
          <div>
            <MeyWordmark element="shadow" name="Prompt" />
            <p className="oc-muted" style={{ margin: "6px 0 0", fontSize: 13 }}>The OpenCode shell, rebuilt on MeyMatrix. Same server, same sessions.</p>
          </div>
        </div>

        <MeyCard>
          <h2 style={{ fontSize: 14, fontWeight: 700, margin: "0 0 8px" }}>Connecting to your server</h2>
          <p style={{ fontSize: 13.5, lineHeight: 1.65, margin: 0 }}>
            MeyPrompt is a client of a running OpenCode service. In production it connects to the MeyAI server
            through its built-in proxy (credentials held server-side); point it at any other server (local or remote) in{" "}
            <Link href="/settings?tab=server" style={{ color: "var(--mey-accent)" }}>Settings · Server</Link>.
            If your server asks for a password, enter it there too — it is stored only in this browser.
            When the server is unreachable, pages say so and link you to Settings · Server — MeyPrompt never shows invented data.
          </p>
        </MeyCard>

        <MeyCard>
          <h2 style={{ fontSize: 14, fontWeight: 700, margin: "0 0 8px" }}>Writing prompts</h2>
          <ul style={{ fontSize: 13.5, lineHeight: 1.7, margin: 0, paddingLeft: 18 }}>
            <li><code>/</code> opens the command menu (init, review, goal, automation…).</li>
            <li><code>@</code> mentions subagents and changed files as context.</li>
            <li><code>+</code> attaches images and files.</li>
            <li>Enter sends; Shift+Enter adds a new line.</li>
            <li>While the agent works, follow-ups steer by default (Settings · Preferences to queue instead).</li>
          </ul>
        </MeyCard>

        <MeyCard>
          <h2 style={{ fontSize: 14, fontWeight: 700, margin: "0 0 8px" }}>Sessions, tools, subagents</h2>
          <p style={{ fontSize: 13.5, lineHeight: 1.65, margin: 0 }}>
            Tool activity collapses into “Used N tools” lines — click to unfold each call. Task calls open their
            nested subagent session. The Review panel lists the session&apos;s changed files with unified diffs;
            the Context panel shows token usage and every raw message. Blocking questions and permission
            requests appear above the composer.
          </p>
        </MeyCard>

        <MeyCard>
          <h2 style={{ fontSize: 14, fontWeight: 700, margin: "0 0 8px" }}>Shortcuts</h2>
          <ul style={{ fontSize: 13.5, lineHeight: 1.7, margin: 0, paddingLeft: 18 }}>
            <li><code>⌘K</code> / <code>Ctrl+K</code> — command palette</li>
            <li><code>Enter</code> — send · <code>Shift+Enter</code> — new line</li>
            <li><code>↑</code> <code>↓</code> — move in the / and @ menus · <code>Esc</code> closes them</li>
          </ul>
        </MeyCard>

        <p className="oc-muted" style={{ fontSize: 12.5 }}>
          Server docs: <a href="https://opencode.ai/docs" target="_blank" rel="noreferrer" style={{ color: "var(--mey-accent)" }}>opencode.ai/docs</a> ·
          Back to <Link href="/" style={{ color: "var(--mey-accent)" }}>sessions</Link>
        </p>
      </div>
    </div>
  );
}
