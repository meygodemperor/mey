/**
 * Dev-only crash catcher for the bench. If the bench throws while drawing
 * (the black-screen case on phones), show the error as text instead of
 * unmounting into darkness — then the message itself is the bug report.
 */
"use client";

import { Component, type ReactNode } from "react";

export default class BenchErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error): { error: Error } {
    return { error };
  }

  componentDidCatch(error: Error): void {
    // eslint-disable-next-line no-console
    console.error("bench crashed:", error);
  }

  render(): ReactNode {
    const { error } = this.state;
    if (error) {
      return (
        <div
          className="grid gap-2 rounded-xl border-av-line bg-card p-4 text-left"
          style={{ border: "2px solid #e03131" }}
          role="alert"
        >
          <p className="font-heading m-0 text-lg leading-tight font-bold">The bench crashed while drawing.</p>
          <p className="m-0 font-mono text-xs break-all">{String((error as Error)?.message ?? error)}</p>
          <p className="m-0 font-mono text-xs break-all opacity-70">
            {String((error as Error)?.stack ?? "").slice(0, 900)}
          </p>
          <p className="av-fineprint m-0 opacity-70">Screenshot or read this out — it names the broken piece.</p>
        </div>
      );
    }
    return this.props.children;
  }
}
