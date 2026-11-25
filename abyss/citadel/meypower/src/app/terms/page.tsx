import type { Metadata } from "next";
import MeyPowerLegalShell from "@/components/MeyPowerLegalShell";
import {
  CONTACT,
  HERO_CALL,
  HERO_JOURNEY,
  ORIGIN_STORY,
  formatRand,
} from "@/lib/content";

export const metadata: Metadata = {
  title: "Coaching terms",
  description:
    "The terms for MeyPower Academy coaching: the Hero's Call, packages, deposits, rescheduling, parent consent, drop-off and collection.",
  alternates: { canonical: "/terms" },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    siteName: "MeyPower Academy",
    title: "Coaching terms — MeyPower Academy",
    description:
      "The terms for the Hero's Call, coaching packages, deposits, rescheduling, parent consent and collection.",
    url: "https://meypower.meyempire.com/terms",
  },
};

export default function TermsPage() {
  return (
    <MeyPowerLegalShell title="Coaching terms" updated="21 October 2026">
      <p>
        These terms apply when you request a Hero&apos;s Call or book a coaching package.
        They are written to be read. If you need a copy in another format, email{" "}
        <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>.
      </p>

      <h2>1. The service</h2>
      <p>
        MeyPower Academy provides one-to-one life coaching for kids 7–14 and adults 18–45.
        Kids&apos; sessions are in Bellville. Adult sessions are in Bellville or online. The
        work is strengths-based, practical and built around the Hero&apos;s Code: find,
        train, use, show.
      </p>

      <h2>2. Coaching is not therapy</h2>
      <p>
        Coaching is not therapy, diagnosis, psychological treatment, medical care or
        emergency support. We do not diagnose conditions or prescribe treatment. If you or
        your child need clinical support, coaching is not a substitute for it. If we think
        another kind of support would be a better fit, we will say so.
      </p>

      <h2>3. Requests and confirmation</h2>
      <p>
        Sending the form is a request, not a confirmed booking. We reply by email{" "}
        {CONTACT.response} with a proposed time, banking details and, for online sessions,
        the video link. A slot is confirmed only when we have agreed a time in writing and
        the payment has reflected.
      </p>

      <h2>4. Fees and deposits</h2>
      <ul>
        <li>
          <strong>The Hero&apos;s Call</strong> is {formatRand(HERO_CALL.price)} for 30
          minutes online. It is a paid conversation, not a free session.
        </li>
        <li>
          <strong>The Origin Story</strong> (kids 7–14) is{" "}
          {formatRand(ORIGIN_STORY.price)}. A 50% deposit of{" "}
          {formatRand(ORIGIN_STORY.deposit)} holds the place; the balance is due before the
          first session.
        </li>
        <li>
          <strong>The Hero&apos;s Journey</strong> (adults 18–45) is{" "}
          {formatRand(HERO_JOURNEY.price)}. A 50% deposit of{" "}
          {formatRand(HERO_JOURNEY.deposit)} holds the place; the balance is due before the
          first session.
        </li>
        <li>Payment is by EFT for now. Banking details arrive with the confirmation email.</li>
        <li>
          Fees include the sessions and the written materials described on the package. They
          do not include transport, childcare, clinical support or anything else we agree in
          writing.
        </li>
      </ul>

      <h2>5. The Hero&apos;s Call credit</h2>
      <p>
        If you book a package within 7 days of the Hero&apos;s Call, the{" "}
        {formatRand(HERO_CALL.price)} fee is credited toward that package. The credit is not
        transferable, cannot be exchanged for cash, and expires if a package is not booked
        within 7 days.
      </p>

      <h2>6. Rescheduling, cancellation and validity</h2>
      <ul>
        <li>
          Please give at least 48 hours&apos; notice to reschedule a session. We will find
          another slot where we can.
        </li>
        <li>
          A missed session without 48 hours&apos; notice is not refunded or rescheduled,
          except where illness or an emergency makes it impossible. Tell us as soon as you
          can and we will be reasonable.
        </li>
        <li>
          Packages are valid for eight weeks from the first session. Unused sessions after
          that period are not refunded, unless we agree otherwise in writing.
        </li>
        <li>
          If you cancel before the first session with at least 7 days&apos; notice, we refund
          the deposit less any bank fees. With less than 7 days&apos; notice, the deposit is
          not refundable unless we cancel or cannot provide the service.
        </li>
        <li>
          If we cancel a session or cannot provide the service, you receive a make-up, credit
          or refund, whichever is appropriate.
        </li>
      </ul>

      <h2>7. Kids and parental consent</h2>
      <p>
        A parent or guardian must complete the booking and sign the Parent Consent &amp;
        Emergency Contact form before a child&apos;s first session. The form covers consent
        to coaching, an emergency contact, collection arrangements and any health or access
        needs that affect the session. We will not start coaching a child without it.
      </p>
      <p>
        All communication about a child goes through the parent or guardian. We do not
        market to children directly. A parent is welcome to stay for the first session. If a
        child is unwell, keep them home and tell us before the session.
      </p>

      <h2>8. Drop-off, collection and transport</h2>
      <p>
        A parent or guardian signs each child in and out at the door. No child leaves
        unaccompanied. Please arrive no earlier than ten minutes before the session. We do
        not provide transport, and we are not responsible for a child before sign-in or
        after collection.
      </p>

      <h2>9. Online sessions</h2>
      <p>
        For online sessions, you need a quiet, private space and a stable connection. For
        kids&apos; online sessions, a parent or guardian should be reachable and the child
        should be in a suitable space. We may pause or end a session if the setting is not
        workable.
      </p>

      <h2>10. Confidentiality and safety</h2>
      <p>
        What a client shares stays between us, within the limits we agree upfront. We may
        need to share information where there is a risk to someone&apos;s safety, where the
        law requires it, or with emergency services. For a child, the parent or guardian is
        kept in the loop in the way we agree during the intake.
      </p>

      <h2>11. Photos and testimonials</h2>
      <p>
        Coaching consent is not marketing consent. No photo, name, school or testimonial
        involving a child is used publicly without a separate, specific consent from the
        parent or guardian. A yes for a private parent update is not a yes for the website.
        Consent can be withdrawn at any time.
      </p>

      <h2>12. Conduct and liability</h2>
      <p>
        Clients are expected to treat people and the studio with care. We may pause or end a
        session if someone is unsafe, unwell or repeatedly disruptive, and we will discuss a
        fair outcome. You remain responsible for your child before sign-in and after
        collection. Nothing in these terms excludes liability that cannot be excluded by
        law.
      </p>

      <h2>13. Privacy</h2>
      <p>
        We handle personal information as described in our{" "}
        <a href="/privacy">privacy notice</a>. Please read it before you book.
      </p>

      <h2>14. Changes</h2>
      <p>
        We may update these terms from time to time. The date at the top shows the latest
        version. If a change affects a booking you have already made, we will email you.
      </p>

      <h2>15. Contact</h2>
      <p>
        Questions about these terms, a payment or a session? Email{" "}
        <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>. We reply{" "}
        {CONTACT.response}.
      </p>
    </MeyPowerLegalShell>
  );
}
