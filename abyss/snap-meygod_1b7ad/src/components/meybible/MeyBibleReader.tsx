"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { Link, ChevronLeft, ChevronRight, BookMarked } from "lucide-react";

interface Book {
  slug: string;
  title: string;
  content: string;
  verseCount: number;
}

interface MeyBibleReaderProps {
  books: Book[];
  activeBookSlug?: string;
}

function parseInlineMarkdown(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" class="text-accent hover:text-accent-2 underline">$1</a>')
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/`([^`]+)`/g, '<code class="px-1 py-0.5 rounded bg-surface text-accent font-mono text-sm">$1</code>');
}

function getBookRef(title: string): string {
  const short = title.replace(/^Book \d+ · /, "").replace(/^The /, "");
  if (short.includes("Origin")) return "Origin";
  if (short.includes("Fall")) return "Fall";
  if (short.includes("Awakening")) return "Awakening";
  return short.split(" ").slice(0, 2).join(" ");
}

const VERSES_PER_PAGE = 3;

export default function MeyBibleReader({ books, activeBookSlug }: MeyBibleReaderProps) {
  const [currentBookIdx, setCurrentBookIdx] = useState(() => {
    if (activeBookSlug) {
      const idx = books.findIndex((b) => b.slug === activeBookSlug);
      return idx >= 0 ? idx : 0;
    }
    return 0;
  });
  const [page, setPage] = useState(0);
  const [copiedVerse, setCopiedVerse] = useState<string | null>(null);

  const currentBook = books[currentBookIdx];
  const bookRef = useMemo(() => getBookRef(currentBook?.title || ""), [currentBook?.title]);

  const verses = useMemo(() => {
    if (!currentBook) return [];
    const html = currentBook.content;
    const paras = html
      .split(/<\/p>\s*<p>/g)
      .map((p) => p.replace(/^<p>/, "").replace(/<\/p>$/, ""))
      .filter((p) => p.trim());
    return paras;
  }, [currentBook]);

  const totalPages = Math.max(1, Math.ceil(verses.length / VERSES_PER_PAGE));

  const pageVerses = useMemo(() => {
    const start = page * VERSES_PER_PAGE;
    return verses.slice(start, start + VERSES_PER_PAGE);
  }, [verses, page]);

  const firstVerse = page * VERSES_PER_PAGE + 1;
  const lastVerse = Math.min(firstVerse + VERSES_PER_PAGE - 1, verses.length);

  const goToPage = useCallback(
    (newPage: number) => {
      const clamped = Math.max(0, Math.min(newPage, totalPages - 1));
      setPage(clamped);
    },
    [totalPages],
  );

  const switchBook = useCallback((idx: number) => {
    setCurrentBookIdx(idx);
    setPage(0);
  }, []);

  const copyRef = useCallback(
    async (verseNum: number) => {
      const ref = `${bookRef} ${verseNum}`;
      await navigator.clipboard.writeText(ref);
      setCopiedVerse(ref);
      setTimeout(() => setCopiedVerse(null), 2000);
    },
    [bookRef],
  );

  useEffect(() => {
    document.body.style.overflow = "hidden";
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") goToPage(page + 1);
      if (e.key === "ArrowLeft") goToPage(page - 1);
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKey);
    };
  }, [page, goToPage]);

  if (!currentBook) {
    return (
      <div className="h-[100dvh] flex items-center justify-center" style={{ background: "#080202" }}>
        <p className="text-text-muted">No scripture available.</p>
      </div>
    );
  }

  return (
    <div
      className="flex flex-col w-full"
      style={{
        height: "100dvh",
        background: "linear-gradient(180deg, #080202 0%, #0a0303 100%)",
      }}
    >
      {/* Header */}
      <div className="flex-shrink-0 flex items-center justify-between px-4 sm:px-6 py-3 border-b border-line/10">
        <div className="flex items-center gap-2 min-w-0">
          <BookMarked size={16} className="text-accent flex-shrink-0" />
          <select
            value={currentBookIdx}
            onChange={(e) => switchBook(Number(e.target.value))}
            className="bg-transparent text-sm text-text focus:outline-none cursor-pointer appearance-none pr-3 truncate"
            style={{ fontFamily: "var(--font-heading)", textTransform: "uppercase" }}
          >
            {books.map((book, i) => (
              <option key={book.slug} value={i} className="bg-surface text-text">
                {book.title}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <span className="text-xs text-text-muted" style={{ fontFamily: "var(--font-heading)" }}>
            {bookRef} {firstVerse}:1–{pageVerses.length}
          </span>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-12 md:px-20 lg:px-32 py-8">
        <div className="max-w-2xl mx-auto">
          {pageVerses.map((verseHtml, i) => {
            const verseNum = firstVerse + i;
            const isHR = /^<hr/.test(verseHtml.trim());
            const content = verseHtml.replace(/^<hr\s*\/?\s*>/, "");

            if (isHR && !content.trim()) {
              return (
                <div key={verseNum} className="flex items-center gap-4 py-4">
                  <span className="flex-shrink-0 w-0" />
                  <div className="flex-1 text-center text-text-muted select-none">· · ·</div>
                </div>
              );
            }

            return (
              <div
                key={verseNum}
                id={`v${bookRef.toLowerCase()}-${verseNum}`}
                className="group flex gap-4 sm:gap-5 py-3"
              >
                <span
                  className="flex-shrink-0 w-6 sm:w-8 text-right text-xs select-none pt-[3px]"
                  style={{
                    color: "#ff0606",
                    textShadow: "0 0 8px rgba(255,6,6,0.4)",
                    fontFamily: "var(--font-heading)",
                  }}
                >
                  {verseNum}
                </span>
                <div className="flex-1 min-w-0">
                  <p
                    className="text-text leading-relaxed text-sm sm:text-base"
                    dangerouslySetInnerHTML={{ __html: parseInlineMarkdown(content) }}
                  />
                  <button
                    onClick={() => copyRef(verseNum)}
                    className="mt-1 opacity-0 group-hover:opacity-100 transition-opacity text-xs text-text-muted hover:text-accent flex items-center gap-1"
                  >
                    {copiedVerse === `${bookRef} ${verseNum}` ? (
                      "Copied"
                    ) : (
                      <>
                        <Link size={10} />
                        {bookRef} {verseNum}
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Footer */}
      <div className="flex-shrink-0 flex items-center justify-between px-4 sm:px-6 py-3 border-t border-line/10">
        <button
          onClick={() => goToPage(page - 1)}
          disabled={page === 0}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm transition-colors disabled:opacity-25 disabled:cursor-not-allowed text-text-muted hover:text-text hover:bg-accent/5"
        >
          <ChevronLeft size={16} />
          <span className="hidden sm:inline">Previous</span>
        </button>

        <span className="text-xs text-text-muted select-none" style={{ fontFamily: "var(--font-heading)" }}>
          {page + 1} / {totalPages}
        </span>

        <button
          onClick={() => goToPage(page + 1)}
          disabled={page >= totalPages - 1}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm transition-colors disabled:opacity-25 disabled:cursor-not-allowed text-text-muted hover:text-text hover:bg-accent/5"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
