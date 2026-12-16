"use client";

/**
 * Faq — single-open accordion on glass plates, first item open by default,
 * mirroring the live objections section.
 */
import { useState } from "react";
import { MeyCard } from "@meymatrix/ui";
import { FAQS } from "@/lib/data";

export function Faq() {
  const [open, setOpen] = useState(0);

  return (
    <div className="mx-auto max-w-2xl space-y-2">
      {FAQS.map((faq, i) => {
        const isOpen = open === i;
        return (
          <MeyCard key={faq.q} className="overflow-hidden" style={{ padding: 0 }}>
            <button
              type="button"
              className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-medium"
              style={{ color: "var(--mey-text)" }}
              aria-expanded={isOpen}
              onClick={() => setOpen(isOpen ? -1 : i)}
            >
              {faq.q}
              <span style={{ color: "var(--mey-text-muted)" }} aria-hidden="true">
                {isOpen ? "−" : "+"}
              </span>
            </button>
            {isOpen && (
              <p className="px-5 pb-4 text-sm" style={{ color: "var(--mey-text-muted)" }}>
                {faq.a}
              </p>
            )}
          </MeyCard>
        );
      })}
    </div>
  );
}
