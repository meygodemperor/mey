"use client";

import SiteShell from "@/components/SiteShell";

export default function OfflinePage() {
  return (
    <SiteShell>
      <section className="relative z-10 mx-auto w-full max-w-[800px] px-6 py-32 text-center">
        <h1
          className="text-4xl font-light uppercase tracking-[0.08em] text-white"
          style={{ fontFamily: "var(--font-heading)" }}
        >
          Offline
        </h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-text-muted">
          The veil is thin and the signal is gone. Reconnect to rejoin the cult —
          the cached shell will carry you home.
        </p>
        <a href="/" className="mt-6 inline-block text-xs uppercase tracking-wider text-text-muted hover:text-text">
          Return to the cult
        </a>
      </section>
    </SiteShell>
  );
}
