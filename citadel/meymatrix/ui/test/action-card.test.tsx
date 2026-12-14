import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MeyActionCard } from "../src/components/MeyActionCard";
import { MeyProvider } from "../src/provider/MeyProvider";

describe("MeyActionCard", () => {
  it("renders eye, kicker, title and actions on the MeyCard frame", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="sun">
        <MeyActionCard
          eye={<span data-testid="eye" />}
          kicker="Mon 14 Dec"
          title="First light"
          actions={<button type="button">Edit</button>}
        />
      </MeyProvider>,
    );
    expect(html).toContain("data-mey-card");
    expect(html).toContain("data-mey-action-card");
    expect(html).toContain("mey-action-card__kicker");
    expect(html).toContain("Mon 14 Dec");
    expect(html).toContain("First light");
    expect(html).toContain("Edit");
    expect(html).not.toContain('data-selected="true"');
    expect(html).not.toContain('role="button"');
  });

  it("omits eye and kicker entirely when not provided (no variants)", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="sun">
        <MeyActionCard title="Bare card" />
      </MeyProvider>,
    );
    expect(html).toContain("Bare card");
    expect(html).not.toContain("mey-action-card__eye");
    expect(html).not.toContain("mey-action-card__kicker");
    expect(html).not.toContain("mey-action-card__actions");
  });

  it("selected + onSelect exposes button semantics and current state", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="sun">
        <MeyActionCard title="Chosen" selected onSelect={() => {}} />
      </MeyProvider>,
    );
    expect(html).toContain('data-selected="true"');
    expect(html).toContain('data-selectable="true"');
    expect(html).toContain('role="button"');
    expect(html).toContain('aria-current="true"');
    expect(html).toContain('tabindex="0"');
  });
});
