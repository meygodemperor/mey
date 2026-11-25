"use client";

import { MeyError } from "@meymatrix/ui";

export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="kk-section">
      <MeyError element="style" title="Something went wrong" error={error} onRetry={reset} />
    </div>
  );
}
