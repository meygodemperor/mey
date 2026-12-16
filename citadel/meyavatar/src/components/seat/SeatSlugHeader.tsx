/**
 * SeatSlugHeader — the top of a depth-based slug page: the eye chain
 * (parent … own) in a row above the page title, framed in the small
 * comic box. Parent eyes link to their pages; the own eye and the title
 * link back up (centerHref: the parent page, or the seat selector at
 * depth one). Previous/next action buttons flank the box, stepping
 * through sibling pages at the same depth — disabled and faded when
 * there are none.
 */
"use client";

import Link from "next/link";
import { MeyActionButton, MeyEye, type MeyGatewayElement } from "@meymatrix/ui";

export interface SeatSlugHeaderEye {
  element: MeyGatewayElement;
  label: string;
  href: string;
}

export interface SeatSlugHeaderProps {
  title: string;
  /** Eye chain, ancestor first, own page last. */
  eyes: SeatSlugHeaderEye[];
  /** Where the own eye / title click goes (up one depth). */
  centerHref: string;
  prev?: { label: string; href: string } | null;
  next?: { label: string; href: string } | null;
}

export default function SeatSlugHeader({ title, eyes, centerHref, prev, next }: SeatSlugHeaderProps) {
  return (
    <>
      {/* Fixed at the same top as every seat tab bar, with its flow slot
          reserved so content starts where it always did. */}
      <div aria-hidden="true" className="seat-tabs-spacer" />
      <div className="seat-tabs-fixed seat-slug-header flex justify-center">
      <div
        className="inline-flex items-center gap-4 rounded-2xl border-2 border-av-ink bg-white px-3 shadow-[4px_4px_0_#1a0b0b]"
        style={{ height: "5.75rem", boxSizing: "border-box" }}
      >
        <MeyActionButton
          element="sun"
          color="sun"
          icon="arrowLeft"
          label={prev ? `Previous: ${prev.label}` : "Previous"}
          size="sm"
          disabled={!prev}
          style={!prev ? { opacity: 0.45 } : undefined}
          href={prev?.href}
        />
        <div className="flex flex-col items-center gap-2">
          <div className="flex items-center gap-3">
            {eyes.map((eye, i) => {
              const isOwn = i === eyes.length - 1;
              return (
                <Link
                  key={`${eye.href}-${i}`}
                  href={isOwn ? centerHref : eye.href}
                  aria-label={isOwn ? `${eye.label} — back to the mandala` : eye.label}
                  title={eye.label}
                  className="block h-11 w-11"
                >
                  {/* Same fixed 44px container as the minimized card eye:
                      cropped, pupil centered, emblem spans the box. */}
                  <MeyEye element={eye.element} fluid crop centerPupil label="" />
                </Link>
              );
            })}
          </div>
          <Link
            href={centerHref}
            aria-label={`${title} — back to the mandala`}
            className="font-heading text-[1.5rem] leading-[1.1] font-bold text-av-ink"
          >
            {title}
          </Link>
        </div>
        <MeyActionButton
          element="sun"
          color="sun"
          icon="arrowRight"
          label={next ? `Next: ${next.label}` : "Next"}
          size="sm"
          disabled={!next}
          style={!next ? { opacity: 0.45 } : undefined}
          href={next?.href}
        />
      </div>
      </div>
    </>
  );
}
