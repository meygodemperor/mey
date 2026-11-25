import { NextResponse } from "next/server";

export const runtime = "nodejs";

/** Where booking requests land. */
const TO = process.env.BOOKING_TO ?? "klipperkiller@meygod.com";
/** Verified sender on the email service. Override with a domain-verified from. */
const FROM = process.env.BOOKING_FROM ?? "KlipperKiller <bookings@meygod.com>";

interface BookingBody {
  name?: unknown;
  phone?: unknown;
  email?: unknown;
  service?: unknown;
  price?: unknown;
  minutes?: unknown;
  date?: unknown;
  notes?: unknown;
  addOns?: unknown;
}

const s = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export async function POST(req: Request) {
  let body: BookingBody;
  try {
    body = (await req.json()) as BookingBody;
  } catch {
    return NextResponse.json({ ok: false, error: "Bad request." }, { status: 400 });
  }

  const name = s(body.name);
  const phone = s(body.phone);
  const email = s(body.email);
  const service = s(body.service);
  const price = s(body.price);
  const minutes = s(body.minutes);
  const date = s(body.date);
  const notes = s(body.notes);
  const addOns = Array.isArray(body.addOns) ? body.addOns.map(s).filter(Boolean) : [];

  if (!name || !phone || !service) {
    return NextResponse.json(
      { ok: false, error: "Name, phone number and service are required." },
      { status: 400 },
    );
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { ok: false, error: "Booking email is not configured yet." },
      { status: 503 },
    );
  }

  const text = [
    "New booking request from the KlipperKiller site.",
    "",
    `Service: ${service}${price ? ` — ${price}${minutes ? ` · ${minutes} min` : ""}` : ""}`,
    addOns.length ? `Add-ons: ${addOns.join(", ")}` : null,
    `Preferred date: ${date || "—"}`,
    "",
    `Name: ${name}`,
    `Phone: ${phone}`,
    email ? `Email: ${email}` : null,
    notes ? `Notes: ${notes}` : null,
  ]
    .filter((l) => l !== null)
    .join("\n");

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: FROM,
        to: [TO],
        subject: `Booking request — ${service} — ${name}`,
        text,
      }),
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      console.error("Resend error", res.status, detail);
      return NextResponse.json(
        { ok: false, error: "Could not send the booking. Please try again." },
        { status: 502 },
      );
    }
  } catch (err) {
    console.error("Booking send failed", err);
    return NextResponse.json(
      { ok: false, error: "Could not send the booking. Please try again." },
      { status: 502 },
    );
  }

  return NextResponse.json({ ok: true });
}
