import fs from "fs";
import path from "path";
import matter from "gray-matter";

export interface MeyBibleBook {
  slug: string;
  title: string;
  description: string;
  date: string;
  tags: string[];
  category: string;
  author: string;
  draft: boolean;
  bookNumber?: number;
  content: string;
  verseCount: number;
}

const MEYBILE_DIR = path.join(process.cwd(), "content", "meybible");

export function getMeyBibleBooks(): MeyBibleBook[] {
  if (!fs.existsSync(MEYBILE_DIR)) return [];

  const files = fs.readdirSync(MEYBILE_DIR).filter((f) => f.endsWith(".mdx"));

  return files
    .map((filename) => {
      const raw = fs.readFileSync(path.join(MEYBILE_DIR, filename), "utf-8");
      const { data, content } = matter(raw);

      const paragraphs = content
        .split(/\n\n+/)
        .filter((p) => p.trim())
        .map((p) => `<p>${p.trim().replace(/\n/g, " ")}</p>`);

      const verseCount = paragraphs.length;

      return {
        slug: filename.replace(/\.mdx$/, ""),
        title: data.title || filename,
        description: data.description || "",
        date: data.date || new Date().toISOString(),
        tags: data.tags || [],
        category: data.category || "MeyBible",
        author: data.author || "MeyGOD",
        draft: data.draft ?? false,
        bookNumber: data.bookNumber,
        content: paragraphs.join("\n"),
        verseCount,
      };
    })
    .filter((b) => !b.draft)
    .sort((a, b) => (a.bookNumber ?? 99) - (b.bookNumber ?? 99));
}
