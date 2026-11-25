import { NextResponse } from "next/server";

export const runtime = "nodejs";

/** Where Hero's Call requests land. */
const TO = process.env.APPLY_TO ?? "meypower@meyempire.com";
/** Verified sender on Resend. Override with a domain-verified from. */
const FROM = process.env.APPLY_FROM ?? "MeyPower Academy <apply@meyempire.com>";

interface ApplyBody {
  track?: unknown;
  name?: unknown;
  email?: unknown;
  phone?: unknown;
  childName?: unknown;
  childAge?: unknown;
  age?: unknown;
  preferred?: unknown;
  notes?: unknown;
  consent?: unknown;
  fee?: unknown;
  company?: unknown;
}

const s = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export async function POST(req: Request) {
  let body: ApplyBody;
  try {
    const parsed: unknown = await req.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ ok: false, error: "Bad request." }, { status: 400 });
    }
    body = parsed as ApplyBody;
  } catch {
    return NextResponse.json({ ok: false, error: "Bad request." }, { status: 400 });
  }

  // Honeypot: a real person never fills this. Pretend success so bots move on.
  if (s(body.company)) return NextResponse.json({ ok: true });

  const track = s(body.track);
  const name = s(body.name);
  const email = s(body.email);
  const phone = s(body.phone);
  const preferred = s(body.preferred);
  const notes = s(body.notes).slice(0, 4000);
  const consent = body.consent === true;
  const fee = body.fee === true;

  if (track !== "kid" && track !== "adult") {
    return NextResponse.json({ ok: false, error: "Choose a child or adult booking." }, { status: 400 });
  }

  if (!name || !phone) {
    return NextResponse.json(
      { ok: false, error: "Your name and phone number are required." },
      { status: 400 },
    );
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ ok: false, error: "Please enter a valid email address." }, { status: 400 });
  }

  if (!consent) {
    return NextResponse.json(
      {
        ok: false,
        error:
          track === "kid"
            ? "Parent or guardian consent is required."
            : "Please agree to the privacy notice and coaching terms.",
      },
      { status: 400 },
    );
  }

  if (!fee) {
    return NextResponse.json(
      { ok: false, error: "Please confirm the Hero's Call fee and confirmation process." },
      { status: 400 },
    );
  }

  let childName = "";
  let childAge: number | undefined;
  let age: number | undefined;

  if (track === "kid") {
    childName = s(body.childName);
    childAge = Number(body.childAge);
    if (!childName) {
      return NextResponse.json({ ok: false, error: "Your child's first name is required." }, { status: 400 });
    }
    if (!Number.isFinite(childAge) || childAge < 7 || childAge > 14) {
      return NextResponse.json(
        { ok: false, error: "The kids' track is for ages 7–14. Email us if your child is outside that range." },
        { status: 400 },
      );
    }
  } else {
    age = Number(body.age);
    if (!Number.isFinite(age) || age < 18 || age > 45) {
      return NextResponse.json(
        { ok: false, error: "The adult track is for ages 18–45. Email us if you are outside that range." },
        { status: 400 },
      );
    }
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { ok: false, error: "Requests are not configured yet. Please email us directly." },
      { status: 503 },
    );
  }

  const text = [
    "New MeyPower Academy Hero's Call request.",
    "",
    `Track: ${track === "kid" ? "Parent/guardian booking for a child" : "Adult booking"}`,
    `Name: ${name}`,
    `Email: ${email}`,
    `Phone: ${phone}`,
    track === "kid" ? `Child: ${childName}, age ${childAge}` : `Age: ${age}`,
    `Preferred time: ${preferred || "Any"}`,
    notes ? `Notes: ${notes}` : null,
    "",
    `Fee acknowledgement: ${fee ? "yes" : "no"}`,
    `${track === "kid" ? "Parent/guardian consent" : "Privacy + coaching terms"}: ${
      consent ? "yes" : "no"
    }`,
  ]
    .filter((line) => line !== null)
    .join("\n");

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: FROM,
        to: [TO],
        reply_to: email,
        subject: `MeyPower Hero's Call — ${name}${childName ? ` / ${childName}` : ""}`,
        text,
      }),
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      console.error("Resend error", res.status, detail);
      return NextResponse.json(
        { ok: false, error: "Could not send the request. Please try again." },
        { status: 502 },
      );
    }
  } catch (err) {
    console.error("Hero's Call send failed", err);
    return NextResponse.json(
      { ok: false, error: "Could not send the request. Please try again." },
      { status: 502 },
    );
  }

  return NextResponse.json({ ok: true });
}
