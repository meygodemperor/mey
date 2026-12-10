import { NextResponse } from "next/server";
import { getSessionUser } from "@meymatrix/auth/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Dictation transcription via the OpenCode Go inference API. The browser
 * records (MediaRecorder) and posts the audio here; the Go key never leaves
 * the server. Go requirements: Bearer key, our own User-Agent (not a
 * generic SDK name), and a stable `x-opencode-session` for the conversation.
 */
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Login required." }, { status: 401 });
  const key = process.env.MEY_AI_GO_API_KEY?.trim() || process.env.OPENCODE_GO_API_KEY?.trim() || "";
  if (!key) {
    return NextResponse.json(
      { error: "Transcription is not configured on the server yet.", code: "go_key_unconfigured" },
      { status: 503 },
    );
  }
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof Blob) || file.size === 0) {
    return NextResponse.json({ error: "No audio was received." }, { status: 400 });
  }
  const upstream = new FormData();
  upstream.append("file", file, "dictation.webm");
  upstream.append("model", process.env.MEY_AI_TRANSCRIBE_MODEL?.trim() || "gpt-transcribe");
  try {
    const response = await fetch("https://opencode.ai/inference/openai/v1/audio/transcriptions", {
      method: "POST",
      headers: {
        authorization: `Bearer ${key}`,
        "user-agent": "meyavatar-ai/1.0",
        "x-opencode-session": crypto.randomUUID(),
      },
      body: upstream,
      signal: AbortSignal.timeout(60_000),
    });
    const body = (await response.json().catch(() => ({}))) as { text?: unknown; error?: { message?: string } };
    if (!response.ok) {
      return NextResponse.json(
        { error: body.error?.message ? `Transcription failed: ${body.error.message}` : `Transcription failed (${response.status}).` },
        { status: 502 },
      );
    }
    return NextResponse.json({ text: typeof body.text === "string" ? body.text : "" });
  } catch {
    return NextResponse.json({ error: "Transcription could not be reached." }, { status: 502 });
  }
}
