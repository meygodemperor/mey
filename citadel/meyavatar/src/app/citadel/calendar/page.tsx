import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import CalendarPage from "@/components/citadel/CalendarPage";

export const metadata: Metadata = {
  title: "Calendar",
  description: "The SA calendar — Super Age, the air seat of MeyAvatar.",
  alternates: { canonical: "/citadel/calendar" },
  robots: { index: false, follow: true },
};

/** The calendar for the new system — isolated here until it generalizes. */
export default function CitadelCalendarPage() {
  return (
    <>
      <MeyPageChrome />
      <CalendarPage />
    </>
  );
}
