import type { Metadata } from "next";
import MeyPowerLegalShell from "@/components/MeyPowerLegalShell";
import { CONTACT } from "@/lib/content";

export const metadata: Metadata = {
  title: "Privacy notice",
  description:
    "How MeyPower Academy collects, uses and protects personal information when you book a Hero's Call or a coaching package in Bellville, Cape Town.",
  alternates: { canonical: "/privacy" },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    siteName: "MeyPower Academy",
    title: "Privacy notice — MeyPower Academy",
    description:
      "How MeyPower Academy handles personal information for coaching bookings, children's consent and email requests.",
    url: "https://meypower.meyempire.com/privacy",
  },
};

export default function PrivacyPage() {
  return (
    <MeyPowerLegalShell title="Privacy notice" updated="21 October 2026">
      <p>
        This notice explains how MeyPower Academy handles personal information when you use
        this website, book a Hero&apos;s Call, or start a coaching package. We keep it plain.
        If anything is unclear, email <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>.
      </p>

      <h2>Who is responsible</h2>
      <p>
        MeyPower Academy is a small coaching practice in Bellville, Cape Town. The parent or
        guardian who books for a child is the person we deal with. For adult coaching, the
        client is the adult. MeyPower Academy is the responsible party for the information
        described below.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>Your name, phone number and email address.</li>
        <li>
          For a child: your child&apos;s first name and age, and any notes you choose to
          share about what would help us work well together.
        </li>
        <li>Your preferred time and the track you are booking.</li>
        <li>Your consent choices and the date you accepted the privacy notice and terms.</li>
        <li>
          Emails and messages you send us, and basic records of sessions, attendance,
          payment status and consent.
        </li>
      </ul>
      <p>
        We do not collect card details on this site. If you book, we send banking details by
        email and reconcile the deposit and balance ourselves. Please do not send sensitive
        medical information through the website form. If your child has a health or access
        need that affects a session, tell us by email or on the consent form so we can plan
        for it.
      </p>

      <h2>Why we use it</h2>
      <ul>
        <li>To reply to your request and arrange the Hero&apos;s Call.</li>
        <li>To confirm a place, plan sessions and prepare materials.</li>
        <li>To keep a basic record of sessions, consent and payment.</li>
        <li>To keep you informed about a booking or package you have started.</li>
        <li>To meet legal, tax and safety obligations.</li>
      </ul>
      <p>
        We rely on your consent and on the steps needed to enter into and perform our
        agreement with you. We do not sell personal information, and we do not use it for
        advertising.
      </p>

      <h2>Children&apos;s information</h2>
      <p>
        A parent or guardian must complete the booking and sign the consent form before a
        child&apos;s first session. We do not market to children directly, and all
        communication about a child goes through the parent or guardian. The coaching
        consent is not marketing consent. No photo or testimonial involving a child is used
        publicly without a separate, specific consent.
      </p>

      <h2>Who sees it</h2>
      <p>
        Only the people who need it to run the practice. We use service providers for email
        delivery and website hosting, and they process the information on our instructions.
        Some providers may process data outside South Africa; we use them under contract and
        take reasonable steps to keep the information protected. We may also share
        information where the law requires it, or with emergency services if a child or
        client is at risk.
      </p>

      <h2>How long we keep it</h2>
      <p>
        If you enquire but do not book, we keep the request for up to 12 months so we can
        answer follow-up questions, then delete it. If you become a client, we keep the
        records needed to run the coaching relationship and meet legal and tax obligations.
        Session notes are kept for up to 12 months after a package ends unless there is a
        reason to keep them longer. You can ask us to delete information sooner where the
        law allows.
      </p>

      <h2>How we protect it</h2>
      <p>
        Access is limited to the people who run the practice. Email and hosting providers
        hold data on their systems under their own security terms. No system is perfectly
        secure, but we take reasonable steps to protect the information we hold and to
        delete it when it is no longer needed.
      </p>

      <h2>Your choices and rights</h2>
      <p>You may ask us to:</p>
      <ul>
        <li>show you the personal information we hold about you or your child;</li>
        <li>correct information that is wrong or out of date;</li>
        <li>delete information that we no longer need;</li>
        <li>withdraw a consent, including photo or testimonial consent; or</li>
        <li>object to a particular use of your information.</li>
      </ul>
      <p>
        Email <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a> and we will respond
        within 30 days. If you are not satisfied, you may complain to the Information
        Regulator of South Africa at{" "}
        <a href="https://inforegulator.org.za" target="_blank" rel="noreferrer">
          inforegulator.org.za
        </a>{" "}
        or <a href="mailto:complaints.IR@justice.gov.za">complaints.IR@justice.gov.za</a>.
      </p>

      <h2>Cookies and local storage</h2>
      <p>
        This site does not use advertising or analytics cookies, and it does not store
        display preferences or other data in your browser&apos;s local storage. Your request
        is only sent when you submit the form.
      </p>

      <h2>Stories and testimonials</h2>
      <p>
        The stories shown on this site at launch are clearly labelled sample layouts. When
        real client or parent feedback is published, it will be used with permission. A
        parent can withdraw that permission at any time. We do not publish a child&apos;s
        name, school or photo without a separate, specific consent.
      </p>

      <h2>Changes</h2>
      <p>
        If this notice changes, we will update the date at the top. If the change affects a
        booking you have already made, we will email you.
      </p>
    </MeyPowerLegalShell>
  );
}
