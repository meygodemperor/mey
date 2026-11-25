import type { Metadata } from "next";
import MeyPowerLegalShell from "@/components/MeyPowerLegalShell";
import { CONTACT } from "@/lib/content";

export const metadata: Metadata = {
  title: "Parent consent & emergency contact",
  description:
    "The printable parent/guardian consent and emergency contact form for MeyPower Academy coaching for kids 7–14.",
  alternates: { canonical: "/consent" },
  robots: { index: false, follow: false },
};

export default function ConsentPage() {
  return (
    <MeyPowerLegalShell
      title="Parent consent & emergency contact"
      updated="21 October 2026"
      tab="Parent form"
    >
      <p>
        Print this page, complete it, sign it and email it to{" "}
        <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a> before your child&apos;s first
        session. If you cannot print it, email us and we will send a copy you can sign
        digitally.
      </p>

      <div className="mpp-consent">
        <h2>1. Parent / guardian</h2>
        <div className="mpp-consent__grid">
          <ConsentField label="Full name" />
          <ConsentField label="Relationship to child" />
          <ConsentField label="Phone" />
          <ConsentField label="Email" />
        </div>

        <h2>2. Child</h2>
        <div className="mpp-consent__grid">
          <ConsentField label="First name and surname" />
          <ConsentField label="Age" />
          <ConsentField label="School (optional)" />
          <ConsentField label="Preferred name (optional)" />
        </div>

        <h2>3. Emergency contact</h2>
        <p>
          This person should be someone other than the parent/guardian signing above, where
          possible.
        </p>
        <div className="mpp-consent__grid">
          <ConsentField label="Name" />
          <ConsentField label="Relationship" />
          <ConsentField label="Phone" />
          <ConsentField label="Alternative phone" />
        </div>

        <h2>4. Collection</h2>
        <p>
          I will collect my child at the agreed time. The following people are also
          authorised to collect my child:
        </p>
        <div className="mpp-consent__grid">
          <ConsentField label="Name and relationship" />
          <ConsentField label="Phone" />
          <ConsentField label="Name and relationship" />
          <ConsentField label="Phone" />
        </div>
        <p>
          I understand that MeyPower Academy does not provide transport, and that my child
          will not leave unaccompanied.
        </p>

        <h2>5. Health, access and anything that would help</h2>
        <p>
          Please tell us about allergies, medical conditions, access needs, or anything else
          that would help us keep your child safe or make the session work. Only share what
          we need to know.
        </p>
        <div className="mpp-consent__block" />

        <h2>6. Consent to coaching</h2>
        <p>
          I consent to my child receiving one-to-one life coaching from MeyPower Academy. I
          understand that coaching is not therapy, diagnosis, psychological treatment,
          medical care or emergency support, and that it is not a substitute for clinical
          support.
        </p>
        <p>
          I understand that I can withdraw this consent by emailing{" "}
          <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>. If a package has already
          started, the coaching terms apply to fees and sessions already booked.
        </p>

        <h2>7. Communication and confidentiality</h2>
        <p>
          I understand that all communication about my child goes through me, the parent or
          guardian. I understand that what my child shares stays between my child and the
          coach, within the limits agreed at the intake and where there is a safety or legal
          reason to share it.
        </p>

        <h2>8. Photos and testimonials (optional and separate)</h2>
        <p>
          Coaching consent is not marketing consent. Please choose separately. You can change
          your mind at any time.
        </p>
        <div className="mpp-consent__checks">
          <p>[ ] Yes — you may use a photo of my child on MeyPower Academy&apos;s website or social media.</p>
          <p>[ ] No — please do not use a photo of my child publicly.</p>
          <p>[ ] Yes — you may use a short testimonial from me, with my first name and suburb only.</p>
          <p>[ ] No — please do not use a testimonial from me.</p>
        </div>

        <h2>9. Signature</h2>
        <p>
          I confirm that the information above is accurate, that I am the parent or legal
          guardian of the child named above, and that I agree to the{" "}
          <a href="/terms">coaching terms</a> and <a href="/privacy">privacy notice</a>.
        </p>
        <div className="mpp-consent__grid">
          <ConsentField label="Parent / guardian signature" />
          <ConsentField label="Date" />
        </div>

        <p className="mpp-consent__note">
          MeyPower Academy · Bellville, Cape Town · {CONTACT.email}
        </p>
      </div>
    </MeyPowerLegalShell>
  );
}

function ConsentField({ label }: { label: string }) {
  return (
    <div className="mpp-consent__field">
      <span>{label}</span>
      <div className="mpp-consent__line" />
    </div>
  );
}
