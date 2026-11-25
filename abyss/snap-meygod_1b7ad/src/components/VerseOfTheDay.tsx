"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface VerseOfTheDay {
  text: string;
  ref: string;
  slug: string;
  verse: number;
}

export default function VerseOfTheDay() {
  const [verse, setVerse] = useState<VerseOfTheDay | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;

    async function fetchVerse() {
      try {
        const res = await fetch("/api/verse-of-the-day");
        if (res.ok) {
          const data = await res.json();
          setVerse(data);
        }
      } catch {
        // silently fail — widget is decorative
      }
    }
    fetchVerse();
  }, [mounted]);

  if (!verse) return null;

  return (
    <div className="rounded-xl border border-line/20 bg-surface/90 p-5 text-center max-w-md mx-auto">
      <p
        className="text-xs uppercase tracking-[0.2em] text-text-muted mb-3"
      >
        Verse of the Day
      </p>
      <blockquote className="text-text leading-relaxed text-sm mb-3 italic">
        &ldquo;{verse.text}&rdquo;
      </blockquote>
      <Link
        href={`/revelations/${verse.slug}#v${verse.verse}`}
        className="text-xs text-accent hover:text-accent-2 transition-colors"
      >
        {verse.ref} {verse.verse}
      </Link>
    </div>
  );
}
