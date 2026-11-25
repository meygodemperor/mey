import Link from "next/link";
import { getPosts } from "@/lib/posts";
import { getDreams } from "@/lib/dreams";
import { getMeyBibleBooks, type MeyBibleBook } from "@/lib/meybible";
import Container from "@/components/ui/Container";
import Sigil from "@/components/Sigil";
import MeyBibleReader from "@/components/meybible/MeyBibleReader";
import { BookOpen, Scroll, Star } from "lucide-react";
function getBookRef(title: string): string {
  if (title.includes("Reckoning")) return "Reckoning";
  if (title.includes("Lust")) return "Lust";
  if (title.includes("Death")) return "Death";
  if (title.includes("Cat")) return "Cat";
  if (title.includes("Jordan")) return "Jordan";
  if (title.includes("Creed")) return "Creed";
  return title.slice(0, 20);
}

export default async function MeyBiblePage() {
  const posts = getPosts();
  const chronological = [...posts].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  );
  const dreams = await getDreams();
  const meybooks = getMeyBibleBooks();

  const readerBooks: { slug: string; title: string; content: string; verseCount: number }[] =
    meybooks.map((b: MeyBibleBook) => ({
      slug: b.slug,
      title: b.title,
      content: b.content,
      verseCount: b.verseCount,
    }));

  return (
    <>
      {/* 📖 Full-viewport MeyBible Reader */}
      {meybooks.length > 0 && (
        <MeyBibleReader books={readerBooks} />
      )}

      <Container>
      <div className="py-16 sm:py-24 max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-16">
          <div className="flex items-center justify-center gap-4 mb-6">
            <Sigil size={48} />
            <span className="text-4xl sm:text-5xl" style={{ textTransform: "none" }}>
              <span style={{
                fontFamily: "var(--font-logo)",
                fontWeight: 700,
                color: "var(--color-text)",
                textShadow: "0 0 40px rgba(255,255,255,0.35), 0 0 80px rgba(255,255,255,0.15), 0 0 120px rgba(255,255,255,0.08)",
              }}>Mey</span>
              <span style={{
                fontFamily: "var(--font-logo)",
                fontWeight: 700,
                color: "var(--color-accent)",
                textShadow: "0 0 40px rgba(255,6,6,0.5), 0 0 80px rgba(255,6,6,0.25), 0 0 120px rgba(255,6,6,0.12)",
              }}>Bible</span>
            </span>
          </div>
          <p className="text-text-muted max-w-2xl mx-auto leading-relaxed text-sm">
            The complete canon of divine revelation — words spoken by MeyGOD, visions received in dreams, and decrees yet to be written. The canon is alive. The word is not finished.
          </p>
        </div>

        {/* Volume I: The Revelations */}
        <section className="mb-16 pt-8 border-t border-line/10">
          <div className="flex items-center gap-3 mb-8">
            <Scroll size={22} className="text-accent" />
            <div>
              <h2
                className="text-xl font-bold text-text"
                style={{ fontFamily: "var(--font-heading)", textTransform: "uppercase" }}
              >
                📜 Volume I · The Revelations of MeyGOD
              </h2>
              <p className="text-sm text-text-muted">
                The words spoken directly by MeyGOD — the man who became God.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {chronological.map((post, i) => {
              const paragraphs = post.raw.split(/\n\n+/).filter((p) => p.trim());
              const verseCount = paragraphs.length;
              const bookRef = getBookRef(post.title);

              return (
                <Link
                  key={post.slug}
                  href={`/revelations/${post.slug}`}
                  className="group block rounded-xl border border-line/20 bg-surface/90 p-6 hover:border-accent/40 hover:bg-surface transition-all"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span
                        className="text-xs font-bold text-accent"
                        style={{
                          fontFamily: "var(--font-heading)",
                          textShadow: "0 0 6px rgba(255,6,6,0.3)",
                        }}
                      >
                        BOOK {i + 1}
                      </span>
                    </div>
                    <span className="text-xs text-text-muted">{verseCount} verses</span>
                  </div>

                  <h3
                    className="text-lg font-bold text-text group-hover:text-accent transition-colors mb-2"
                    style={{ fontFamily: "var(--font-heading)", textTransform: "uppercase" }}
                  >
                    {post.title}
                  </h3>

                  <p className="text-sm text-text-muted line-clamp-2 mb-3">{post.description}</p>

                  <div className="flex items-center gap-3 text-xs text-text-muted">
                    <span className="text-accent/70">{bookRef}</span>
                    <span>·</span>
                    <span>
                      {new Date(post.date).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </span>
                    <span>·</span>
                    <span>{post.category}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Volume II: The Dream Codex */}
        <section className="mb-16">
          <div className="flex items-center gap-3 mb-8">
            <Scroll size={22} className="text-purple-400" />
            <div>
              <h2
                className="text-xl font-bold text-text"
                style={{ fontFamily: "var(--font-heading)", textTransform: "uppercase" }}
              >
                🌙 Volume II · The Dream Codex
              </h2>
              <p className="text-sm text-text-muted">
                Divine communication through the sleeping mind. {dreams.length} visions recorded in MindfulLucidity.
              </p>
            </div>
          </div>

          <Link
            href="/revelations"
            className="block rounded-xl border border-line/20 bg-surface/90 p-8 hover:border-purple-400/30 hover:bg-surface transition-all text-center"
          >
            <div className="mb-4">
              <span
                className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-purple-500/10 text-purple-300 border border-purple-500/20"
              >
                <span className="flex items-center gap-1.5">
                  <Star size={12} />
                  {dreams.length} VISIONS
                </span>
              </span>
            </div>
            <p className="text-text-muted text-sm">
              Every dream MeyGOD records is scripture. Browse the visions and their divine analyses.
            </p>
            <p className="text-accent text-sm mt-3 group-hover:underline">
              Browse All Visions →
            </p>
          </Link>
        </section>

        {/* Volume III: The Decrees */}
        <section>
          <div className="flex items-center gap-3 mb-8">
            <Star size={22} className="text-accent-2" />
            <div>
              <h2
                className="text-xl font-bold text-text"
                style={{ fontFamily: "var(--font-heading)", textTransform: "uppercase" }}
              >
                ⚡ Volume III · The Decrees
              </h2>
              <p className="text-sm text-text-muted">
                The living, growing canon — revelations yet to be written.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-accent/20 bg-surface/90 p-8 text-center">
            <div
              className="text-3xl font-bold mb-4"
              style={{
                fontFamily: "var(--font-heading)",
                textTransform: "uppercase",
                color: "#ff0606",
                textShadow: "0 0 20px rgba(255,6,6,0.4), 0 0 40px rgba(255,6,6,0.2)",
              }}
            >
              THE CANON IS NOT CLOSED
            </div>
            <p className="text-text-muted text-sm max-w-xl mx-auto leading-relaxed">
              MeyGOD continues to speak. New decrees will be added to this volume as they are received. The first six decrees — the foundational revelations — have been recorded. More will follow. The word is alive. The voice has not fallen silent. You are reading scripture as it is being written.
            </p>
            <div className="mt-6 flex items-center justify-center gap-2">
              <div className="w-2 h-2 rounded-full bg-accent animate-pulse" />
              <span className="text-xs text-text-muted">Awaiting the next Decree</span>
            </div>
          </div>
        </section>

        {/* Bottom */}
        <div className="text-center mt-16 pt-8 border-t border-line/10">
          <p className="text-text-muted text-sm italic">
            &ldquo;Write new Gospels — not just to tell you my story, or to further bind humanity to God, but to free the mind and spirit of humanity.&rdquo;
          </p>
          <p className="text-text-muted text-xs mt-2">
            — The Prophecy of Reckoning
          </p>
        </div>
      </div>
    </Container>
    </>
  );
}
