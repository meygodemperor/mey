import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

export const supabase = createClient(supabaseUrl, supabaseKey);

export async function getComments(pageSlug: string) {
  const { data } = await supabase
    .from("comments")
    .select("*")
    .eq("page_slug", pageSlug)
    .order("created_at", { ascending: false });
  return data || [];
}

export async function addComment(
  pageSlug: string,
  authorName: string,
  content: string
) {
  return supabase.from("comments").insert({ page_slug: pageSlug, author_name: authorName, content });
}

export async function addSubscriber(email: string) {
  return supabase.from("subscribers").insert({ email });
}
