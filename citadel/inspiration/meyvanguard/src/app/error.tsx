"use client";

import { MeyError } from "@meygod/ui";

export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="section">
      <MeyError
        title="Something went wrong"
        error={error}
        onRetry={reset}
      />
    </div>
  );
}
