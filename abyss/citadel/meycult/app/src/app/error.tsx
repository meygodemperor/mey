"use client";

import { MeyError } from "@meygod/ui";

export default function Error({ reset }: { reset: () => void }) {
  return <MeyError title="Something went wrong" onRetry={reset} />;
}
