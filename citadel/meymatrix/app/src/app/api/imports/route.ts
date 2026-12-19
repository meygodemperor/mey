import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@meymatrix/supabase/server";

/**
 * POST /api/imports — accept a headset/simulator export file, store
 * it in the owner's folder of the meymatrix-imports bucket, and
 * queue an import row (status `queued`). Parsing is a separate job
 * step: POST /api/imports/parse. Nothing is parsed here.
 */
const MAX_BYTES = 2 * 1024 * 1024;

export async function POST(request: NextRequest) {
  const client = await createServerSupabaseClient();
  const { data } = await client.auth.getUser();
  if (!data.user) return NextResponse.json({ error: "not signed in" }, { status: 401 });

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "expected a file upload" }, { status: 400 });
  }
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "no file supplied" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "file over the 2MB import limit" }, { status: 413 });
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, "-").slice(0, 120) || "export";
  const storagePath = `${data.user.id}/${crypto.randomUUID()}-${safeName}`;
  const { error: upErr } = await client.storage
    .from("meymatrix-imports")
    .upload(storagePath, file, { contentType: file.type || "text/plain", upsert: false });
  if (upErr) {
    return NextResponse.json({ error: `storage upload failed: ${upErr.message}` }, { status: 400 });
  }

  const { data: row, error } = await client
    .from("meymatrix_imports")
    .insert({ user_id: data.user.id, file_name: file.name, status: "queued", storage_path: storagePath })
    .select("*")
    .single();
  if (error || !row) {
    return NextResponse.json({ error: error?.message ?? "import row failed" }, { status: 400 });
  }
  return NextResponse.json({ import: row });
}

export async function GET() {
  const client = await createServerSupabaseClient();
  const { data } = await client.auth.getUser();
  if (!data.user) return NextResponse.json({ error: "not signed in" }, { status: 401 });
  const { data: rows } = await client
    .from("meymatrix_imports")
    .select("*")
    .eq("user_id", data.user.id)
    .order("created_at", { ascending: false })
    .limit(20);
  return NextResponse.json({ imports: rows ?? [] });
}
