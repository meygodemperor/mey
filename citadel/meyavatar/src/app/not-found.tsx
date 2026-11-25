import type { Metadata } from "next";
import { MeyButton } from "@meymatrix/ui";

export const metadata: Metadata = {
  title: "Not in this universe",
  robots: { index: false, follow: false },
};

/**
 * 404 — a dead end in the comic. Same paper voice, no apology theatre: state
 * the problem, hand over two ways back.
 */
export default function NotFound() {
  return (
    <section className="av-section-tight" aria-labelledby="notfound-title">
        <div className="av-container grid grid-cols-1">
          <div>
            <p className="av-kicker">Error 404</p>
            <h1 id="notfound-title" className="av-h1">
              This page is not <em>in this universe.</em>
            </h1>
            <p className="av-lede">
              Either the address is wrong, or the page was retired to make room for a better one.
              Neither is a crisis. The festival is still on.
            </p>
            <div className="mt-[1.6rem] flex flex-wrap gap-[0.7rem]">
              <MeyButton element="sun" href="/" size="lg">
                Back home
              </MeyButton>
              <MeyButton element="sun" href="/festival" size="lg" variant="outline">
                The festival <span aria-hidden="true">→</span>
              </MeyButton>
            </div>
          </div>
        </div>
      </section>
  );
}
