"use client";

import { MeyButton } from "@meymatrix/ui";
import { SITE } from "@/lib/site";

/**
 * The error boundary. No stack trace in the copy — the visitor gets one plain
 * sentence, a retry, and a human address.
 */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="av-section-tight" aria-labelledby="error-title">
        <div className="av-container grid grid-cols-1">
          <div>
            <p className="av-kicker">Something broke</p>
            <h1 id="error-title" className="av-h1">
              Even heroes have <em>a bad page.</em>
            </h1>
            <p className="av-lede">
              This one failed on our side, not yours. Try again — and if it keeps failing, write to{" "}
              <a className="av-link" href={`mailto:${SITE.email}`}>
                {SITE.email}
              </a>{" "}
              and a person will answer.
            </p>
            {error.digest && <p className="av-fineprint">Reference: {error.digest}</p>}
            <div className="mt-[1.6rem] flex flex-wrap gap-[0.7rem]">
              <MeyButton element="sun" size="lg" onClick={reset}>
                Try again
              </MeyButton>
              <MeyButton element="sun" href="/" size="lg" variant="outline">
                Back home
              </MeyButton>
            </div>
          </div>
        </div>
      </section>
  );
}
