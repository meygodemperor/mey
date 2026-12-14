import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MeyMasterDetailLayout } from "../src/components/MeyMasterDetailLayout";
import { MeyProvider } from "../src/provider/MeyProvider";

describe("MeyMasterDetailLayout", () => {
  it("renders list and detail panes with labels, list-first on mobile", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="sun">
        <MeyMasterDetailLayout list={<p>Cards</p>} detail={<p>Entry</p>} listLabel="Journal" detailLabel="Entry" />
      </MeyProvider>,
    );
    expect(html).toContain('data-mey-master-detail-layout');
    expect(html).toContain('data-mobile-view="list"');
    expect(html).toContain('aria-label="Journal"');
    expect(html).toContain('aria-label="Entry"');
    expect(html).toContain("Cards");
    expect(html).toContain("Entry");
    expect(html).not.toContain("mey-master-detail-layout__back");
  });

  it("detail mobileView and onBack render the back affordance", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="sun">
        <MeyMasterDetailLayout
          list={<p>Cards</p>}
          detail={<p>Entry</p>}
          mobileView="detail"
          onBack={() => {}}
          backLabel="All entries"
        />
      </MeyProvider>,
    );
    expect(html).toContain('data-mobile-view="detail"');
    expect(html).toContain("mey-master-detail-layout__back");
    expect(html).toContain("All entries");
  });

  it("detailScroll=false swaps in the no-scroll detail class", () => {
    const html = renderToStaticMarkup(
      <MeyProvider element="sun">
        <MeyMasterDetailLayout list={<p>Cards</p>} detail={<p>Stage</p>} detailScroll={false} />
      </MeyProvider>,
    );
    expect(html).toContain("mey-master-detail-layout__detail--no-scroll");
  });
});
