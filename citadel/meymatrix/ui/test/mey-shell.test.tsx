import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MeyShell } from "../src/shell/MeyShell";

describe("MeyShell nav clearance", () => {
  it("adds has-nav + content classes when a nav slot renders", () => {
    const html = renderToStaticMarkup(
      <MeyShell theme="way" nav={() => <div>NAV</div>}>
        <p>Body</p>
      </MeyShell>,
    );
    expect(html).toContain("mey-shell--has-nav");
    expect(html).toContain("mey-shell-content");
    expect(html).toContain("Body");
  });

  it("omits clearance when navClearance is false (self-clearing stages)", () => {
    const html = renderToStaticMarkup(
      <MeyShell theme="way" navClearance={false} nav={() => <div>NAV</div>}>
        <p>Body</p>
      </MeyShell>,
    );
    expect(html).not.toContain("mey-shell--has-nav");
    expect(html).toContain("mey-shell-content");
  });

  it("omits the has-nav class without a nav slot (deck shells)", () => {
    const html = renderToStaticMarkup(
      <MeyShell theme="way" main={false} skipLink={false}>
        <p>Deck</p>
      </MeyShell>,
    );
    expect(html).not.toContain("mey-shell--has-nav");
    expect(html).toContain("Deck");
  });
});
