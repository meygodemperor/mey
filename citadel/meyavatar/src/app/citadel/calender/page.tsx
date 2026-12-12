import type { Metadata } from "next";
import { MeyPageChrome } from "@meymatrix/ui";
import CalendarPage from "@/components/citadel/CalendarPage";

export const metadata: Metadata = {
  title: "Calender",
  description: "The SA calender — Super Age, the air seat of MeyAvatar.",
  alternates: { canonical: "/citadel/calender" },
  robots: { index: false, follow: true },
};

/** Alias of /citadel/calendar under the other spelling. */
export default function CitadelCalenderPage() {
  return (
    <>
      <MeyPageChrome />
      <CalendarPage />
    </>
  );
}
