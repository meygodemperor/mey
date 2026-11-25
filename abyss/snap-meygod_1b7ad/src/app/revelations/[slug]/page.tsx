import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPost, getPosts } from "@/lib/posts";
import { getDream, getDreams } from "@/lib/dreams";
import { TableOfContents } from "@/components/navigation/TableOfContents";
import { extractHeadings } from "@/lib/toc";
import { BackToTop } from "@/components/navigation/BackToTop";
import { ScrollProgress } from "@/components/navigation/ScrollProgress";
import PostHeader from "@/components/post/PostHeader";
import RelatedPosts from "@/components/post/RelatedPosts";
import { DreamTabs } from "@/components/post/DreamTabs";
import { RevelationTabs } from "@/components/post/RevelationTabs";
import { ShareButtons } from "@/components/ShareButtons";
import { ConfessionSection } from "@/components/ConfessionSection";
import JsonLd from "@/components/JsonLd";
import { SITE_URL } from "@/lib/constants";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  const [posts, dreams] = await Promise.all([Promise.resolve(getPosts()), getDreams()]);
  return [
    ...posts.map((p) => ({ slug: p.slug })),
    ...dreams.map((d) => ({ slug: d.slug })),
  ];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug) || await getDream(slug);
  if (!post) return {};

  return {
    title: post.title,
    description: post.description,
    openGraph: {
      title: post.title,
      description: post.description,
      type: "article",
      publishedTime: post.date,
      tags: post.tags,
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.description,
    },
    alternates: {
      canonical: `${SITE_URL}/revelations/${slug}`,
    },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = getPost(slug) || await getDream(slug);
  if (!post) notFound();

  const isDream = (post as any).isDream === true;

  const rawToc = (post as any).toc || extractHeadings((post as any).raw || (post as any).content || "");
  const toc = rawToc.map((entry: any) => ({
    id: entry.id || entry.url?.replace("#", "") || "",
    text: entry.text || entry.value || "",
    depth: entry.depth || 2,
  }));

  const postUrl = `${SITE_URL}/revelations/${slug}`;

  const articleBody = (
    <>
      <PostHeader post={post as any} />

      {isDream ? (
        <DreamTabs
          revelation={(post as any).content}
          analyses={(post as any).analyses || []}
        />
      ) : (
        <RevelationTabs
          publishedCode={(post as any).code}
          rawContent={(post as any).raw || ""}
          bookTitle={post.title}
          scriptureFilename={(post as any).scripture || ""}
        />
      )}

      <div className="mt-8">
        <ShareButtons title={post.title} url={postUrl} />
      </div>

      {isDream && (
        <div className="mt-6 not-prose">
          <a
            href={`https://mindfullucidity.vercel.app/journal/${(post as any).mindfullucidityId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-purple-400 hover:text-purple-300 transition-colors"
          >
            Recorded in MindfulLucidity →
          </a>
        </div>
      )}

      <ConfessionSection pageSlug={slug} />
    </>
  );

  return (
    <>
      <ScrollProgress />
      {toc.length > 0 ? (
        <div className="relative flex gap-10 max-w-[1200px] mx-auto px-6 pt-20 sm:pt-28 pb-12 sm:pb-24">
          <article className="flex-1 min-w-0 max-w-3xl rounded-2xl border border-line/20 bg-surface/90 p-6 sm:p-10">
            {articleBody}
          </article>
          <aside className="hidden lg:block w-64 flex-shrink-0">
            <TableOfContents headings={toc} />
          </aside>
        </div>
      ) : (
        <div className="max-w-3xl mx-auto px-6 pt-20 sm:pt-28 pb-12 sm:pb-24">
          <article className="rounded-2xl border border-line/20 bg-surface/90 p-6 sm:p-10">
            {articleBody}
          </article>
        </div>
      )}
      <div className="max-w-[1200px] mx-auto px-6">
        <RelatedPosts slug={slug} />
      </div>
      <BackToTop />
      <JsonLd post={post as any} />
    </>
  );
}
