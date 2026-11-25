import { NextResponse } from "next/server";
import { getPosts } from "@/lib/posts";

function getBookRef(title: string): string {
  if (title.includes("Reckoning")) return "Reckoning";
  if (title.includes("Lust")) return "Lust";
  if (title.includes("Death")) return "Death";
  if (title.includes("Cat")) return "Cat";
  if (title.includes("Jordan")) return "Jordan";
  if (title.includes("Creed")) return "Creed";
  return title.split(" ").slice(0, 2).join(" ");
}

export async function GET() {
  const posts = getPosts();
  if (posts.length === 0) {
    return NextResponse.json(null);
  }

  const allVerses = posts.flatMap((post) => {
    const paragraphs = post.raw.split(/\n\n+/).filter((p) => p.trim());
    const bookRef = getBookRef(post.title);
    return paragraphs.map((text, i) => ({
      text: text.replace(/\n/g, " ").slice(0, 180) + (text.length > 180 ? "..." : ""),
      ref: bookRef,
      slug: post.slug,
      verse: i + 1,
    }));
  });

  if (allVerses.length === 0) {
    return NextResponse.json(null);
  }

  const today = new Date();
  const dayOfYear = Math.floor(
    (today.getTime() - new Date(today.getFullYear(), 0, 0).getTime()) / (1000 * 60 * 60 * 24),
  );
  const index = dayOfYear % allVerses.length;

  return NextResponse.json(allVerses[index]);
}
