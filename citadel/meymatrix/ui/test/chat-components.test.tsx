import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MeyProvider } from "../src/provider/MeyProvider";
import {
  MeyChatComposer,
  MeyDiffView,
  MeyMarkdown,
  MeyModelPicker,
  MeyQuestionCard,
  MeyTodoPanel,
  MeyToolCall,
  MeyToolRun,
  MeyAgentPicker,
  MeyWorkingIndicator,
  MeySessionList,
  MeyContextPanel,
  MeyReviewPanel,
  MeyTabStrip,
  MeyUsageMeter,
  formatCompactCount,
} from "../src/chat";

function render(node: React.ReactNode) {
  return renderToStaticMarkup(<MeyProvider element="shadow">{node}</MeyProvider>);
}

describe("MeyChatComposer", () => {
  it("renders the plate with placeholder, chips, and send button", () => {
    const html = render(
      <MeyChatComposer
        placeholder="Ask anything…"
        defaultValue="hel"
        attachments={[{ id: "a1", label: "notes.md" }]}
        onSend={() => {}}
      />,
    );
    expect(html).toContain("mey-chat-composer");
    expect(html).toContain("Ask anything…");
    expect(html).toContain("notes.md");
    expect(html).toContain("aria-label=\"Send\"");
  });

  it("shows the slash menu for a leading command query", () => {
    const html = render(
      <MeyChatComposer
        defaultValue="/co"
        slashItems={[{ id: "compact", label: "compact", description: "Summarize" }, { id: "fork", label: "fork" }]}
      />,
    );
    expect(html).toContain("/compact");
    expect(html).toContain("Summarize");
    expect(html).not.toContain("/fork");
  });

  it("renders a stop control while busy", () => {
    const html = render(<MeyChatComposer defaultValue="go" busy onStop={() => {}} />);
    expect(html).toContain("aria-label=\"Stop\"");
  });
});

describe("MeyToolCall", () => {
  it("renders name, brief, status, and unfolded input/output", () => {
    const html = render(
      <MeyToolCall name="read" brief="src/app/page.tsx" status="completed" input="/mey/x.ts" output="line one" defaultOpen />,
    );
    expect(html).toContain("mey-tool-call");
    expect(html).toContain("read");
    expect(html).toContain("src/app/page.tsx");
    expect(html).toContain("completed");
    expect(html).toContain("line one");
  });
});

describe("MeyDiffView", () => {
  it("classifies unified diff lines", () => {
    const html = render(<MeyDiffView title="a.ts" diff={"--- a/a.ts\n+++ b/a.ts\n@@ -1 +1 @@\n-old\n+new\n same"} />);
    expect(html).toContain("mey-diff-view__line--del");
    expect(html).toContain("mey-diff-view__line--add");
    expect(html).toContain("mey-diff-view__line--hunk");
    expect(html).toContain("mey-diff-view__line--context");
  });
});

describe("MeyMarkdown", () => {
  it("renders headings, lists, code fences, and inline emphasis without raw HTML", () => {
    const html = render(
      <MeyMarkdown text={"# Title\n\nSome **bold** and `code`.\n\n- one\n- two\n\n```ts\nconst x = 1;\n```\n\n<script>alert(1)</script>"} />,
    );
    expect(html).toContain("<h1");
    expect(html).toContain("<strong>bold</strong>");
    expect(html).toContain("<code>code</code>");
    expect(html).toContain("<li>one</li>");
    expect(html).toContain("const x = 1;");
    expect(html).not.toContain("<script>alert");
  });

  it("renders tables", () => {
    const html = render(<MeyMarkdown text={"| A | B |\n| --- | --- |\n| 1 | 2 |"} />);
    expect(html).toContain("mey-markdown__table");
    expect(html).toContain(">A<");
    expect(html).toContain(">2<");
  });
});

describe("MeyQuestionCard", () => {
  it("renders options and a disabled-until-answered submit", () => {
    const html = render(
      <MeyQuestionCard
        questions={[{ header: "Choice", question: "Pick one?", options: [{ label: "Alpha", description: "first" }, { label: "Beta" }] }]}
      />,
    );
    expect(html).toContain("Pick one?");
    expect(html).toContain("Alpha");
    expect(html).toContain("first");
    expect(html).toContain("disabled");
  });
});

describe("MeyTodoPanel", () => {
  it("derives the done count from items", () => {
    const html = render(
      <MeyTodoPanel todos={[{ content: "a", status: "completed" }, { content: "b", status: "pending" }, { content: "c", status: "in_progress" }]} />,
    );
    expect(html).toContain("1/3 done");
    expect(html).toContain("is-in_progress");
  });
});

describe("MeyUsageMeter", () => {
  it("formats compact counts and renders the ring label", () => {
    expect(formatCompactCount(46000)).toBe("46k");
    expect(formatCompactCount(9254320)).toBe("9.3M");
    expect(formatCompactCount(840)).toBe("840");
    const html = render(<MeyUsageMeter used={46000} limit={1048576} />);
    expect(html).toContain("46k");
    expect(html).toContain("46,000");
  });
});

describe("MeyModelPicker", () => {
  it("labels the button from the selected model", () => {
    const html = render(
      <MeyModelPicker
        value="m1"
        models={[{ id: "m1", name: "Muse Ember 1.1 Free", providerID: "opencode-go", providerName: "OpenCode Go" }]}
      />,
    );
    expect(html).toContain("OpenCode Go");
    expect(html).toContain("Muse Ember 1.1 Free");
  });
});

describe("MeyToolRun", () => {
  it("aggregates the summary from the run's tools", () => {
    const html = render(
      <MeyToolRun tools={[
        { name: "execute", brief: "pwd" },
        { name: "execute", brief: "ls" },
        { name: "read", brief: "a.ts" },
      ]} />,
    );
    expect(html).toContain("Used 3 Execute, Read");
  });

  it("singularizes one-tool runs and renders nothing for empty runs", () => {
    const one = render(<MeyToolRun tools={[{ name: "bash", brief: "ls" }]} />);
    expect(one).toContain("Used 1 Shell");
    const none = render(<MeyToolRun tools={[]} />);
    expect(none).not.toContain("Used");
  });
});

describe("MeyAgentPicker + MeyWorkingIndicator", () => {
  it("labels the button from the selected agent", () => {
    const html = render(<MeyAgentPicker value="plan" agents={[{ id: "build", name: "Build", mode: "primary" }, { id: "plan", name: "Plan", mode: "primary" }]} />);
    expect(html).toContain("Plan");
    expect(html).toContain("mey-agent-picker__button");
  });

  it("renders the working label", () => {
    const html = render(<MeyWorkingIndicator label="Thinking" />);
    expect(html).toContain("Thinking");
    expect(html).toContain("mey-working-indicator__dot");
  });
});

describe("MeySessionList / panels / tab strip", () => {
  it("groups sessions by day with derived labels", () => {
    const now = Date.now();
    const html = render(
      <MeySessionList sessions={[
        { id: "a", title: "Today one", projectLabel: "mey", updated: now },
        { id: "b", title: "Old one", projectLabel: "notes", updated: now - 3 * 86_400_000 },
      ]} />,
    );
    expect(html).toContain("Today one");
    expect(html).toContain("mey-session-list__group-label");
  });

  it("renders context rows and raw items", () => {
    const html = render(
      <MeyContextPanel rows={[["Messages", "3"]]} rawItems={[{ id: "m1", label: "user • msg_1", timeLabel: "now" }]} />,
    );
    expect(html).toContain("Messages");
    expect(html).toContain("user • msg_1");
  });

  it("renders review files with derived counts", () => {
    const html = render(<MeyReviewPanel files={[{ file: "a.ts", patch: "--- a\n+++ b\n-x\n+y\n+z" }]} />);
    expect(html).toContain("a.ts");
    expect(html).toContain("+2");
    expect(html).toContain("−1");
  });

  it("renders tab pills with close controls", () => {
    const html = render(<MeyTabStrip tabs={[{ id: "s1", title: "Alpha" }]} activeId="s1" hrefFor={(id) => `/session/${id}`} onClose={() => {}} />);
    expect(html).toContain("Alpha");
    expect(html).toContain('aria-label="Close Alpha"');
  });
});
