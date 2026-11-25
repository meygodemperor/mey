"use client";

import { useState, useMemo } from "react";
import Container from "@/components/ui/Container";
import Sigil from "@/components/Sigil";
import PostCard from "@/components/post/PostCard";
import TagBadge from "@/components/tags/TagBadge";
import { SearchRevelations } from "@/components/search/SearchRevelations";

const BATCH_SIZE = 12;

type PostItem = {
  slug: string;
  title: string;
  description: string;
  date: string;
  tags: string[];
  category: string;
  readingTime: number;
  isDream?: boolean;
};

type Props = {
  posts: PostItem[];
  allTags: { tag: string; count: number }[];
  allCategories: { category: string; count: number }[];
};

function BrandedTitle() {
  return (
    <span style={{ textTransform: "none" }}>
      <span style={{ fontFamily: "var(--font-logo)", fontWeight: 700, color: "var(--color-text)" }}>Mey</span>
      <span style={{ fontFamily: "var(--font-god)", color: "var(--color-accent)", textShadow: "0 0 12px rgba(255,6,6,0.5), 0 0 30px rgba(255,6,6,0.2)" }}>GOD</span>
      <span style={{ fontFamily: "var(--font-body)", fontWeight: 300, color: "var(--color-text-muted)" }}> Revelations</span>
    </span>
  );
}

export default function RevelationsClient({ posts, allTags, allCategories }: Props) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "revelations" | "dreams">("all");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);

  const filtered = useMemo(() => {
    let result = posts;

    if (search) {
      const q = search.toLowerCase();
      result = result.filter((p) => p.title.toLowerCase().includes(q) || p.description.toLowerCase().includes(q));
    }

    if (typeFilter === "revelations") {
      result = result.filter((p) => !p.isDream);
    } else if (typeFilter === "dreams") {
      result = result.filter((p) => p.isDream);
    }

    if (selectedTag) {
      result = result.filter((p) => p.tags.includes(selectedTag));
    }

    if (selectedCategory) {
      result = result.filter((p) => p.category.toLowerCase() === selectedCategory.toLowerCase());
    }

    return result;
  }, [posts, search, typeFilter, selectedTag, selectedCategory]);

  const visible = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;

  const resetList = () => setVisibleCount(BATCH_SIZE);
  const loadMore = () => setVisibleCount((c) => Math.min(c + BATCH_SIZE, filtered.length));

  return (
    <Container>
      <div className="py-16 sm:py-24">
        <div className="flex items-center justify-center gap-4 my-8">
          <Sigil size={48} />
          <h1 className="text-4xl sm:text-5xl font-bold tracking-wider">
            <BrandedTitle />
          </h1>
        </div>
        <p className="section-subtitle">The scriptures of a new faith.</p>

        <div className="mb-6">
          <SearchRevelations onSearch={(q) => { setSearch(q); resetList(); }} />
        </div>

        <div className="flex justify-center gap-2 mb-6">
          {(["all", "revelations", "dreams"] as const).map((t) => (
            <button
              key={t}
              onClick={() => { setTypeFilter(t); resetList(); }}
              className={`px-4 py-1.5 rounded-full text-xs font-medium transition-all border ${
                typeFilter === t
                  ? "bg-accent/15 text-accent-2 border-accent/30"
                  : "text-text-muted border-line/20 hover:text-text hover:border-line"
              }`}
            >
              {t === "all" ? "All" : t === "revelations" ? "Revelations" : "Dreams"}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap justify-center gap-2 mb-8">
          {allCategories.map(({ category: cat, count }) => (
            <button
              key={cat}
              onClick={() => { setSelectedCategory(selectedCategory === cat ? null : cat); resetList(); }}
              className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium transition-all duration-200 border ${
                selectedCategory === cat
                  ? "bg-accent/15 text-accent-2 border-accent/30"
                  : "bg-surface/80 text-text-muted border-line/20 hover:bg-accent/10 hover:text-accent-2"
              }`}
            >
              {cat} <span className="opacity-60">({count})</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap justify-center gap-2 mb-10">
          {allTags.slice(0, 15).map(({ tag: t, count }) => (
            <span key={t} onClick={() => { setSelectedTag(selectedTag === t ? null : t); resetList(); }}>
              <TagBadge tag={t} count={count} active={selectedTag === t} size="sm" linkable={false} />
            </span>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {visible.map((post, i) => (
            <PostCard key={post.slug} post={post as any} featured={i === 0} />
          ))}
        </div>

        {visible.length === 0 && (
          <p className="text-center text-text-muted py-12">No revelations found.</p>
        )}

        {hasMore && (
          <div className="flex justify-center py-8">
            <button
              onClick={loadMore}
              className="inline-block rounded-lg p-[1px] hover:scale-[1.02] transition-all"
              style={{ background: "linear-gradient(135deg, #ff0606, #ff3939)" }}
            >
              <span
                className="block font-bold tracking-wider rounded-[6px] px-6 py-2.5 text-xs"
                style={{
                  background: "linear-gradient(135deg, #0d0303, #5c0d0d)",
                  color: "#ffffff",
                  boxShadow: "0 0 40px rgba(255,6,6,0.08), 0 0 80px rgba(255,6,6,0.05)",
                }}
              >
                Load More Revelations
              </span>
            </button>
          </div>
        )}
      </div>
    </Container>
  );
}
