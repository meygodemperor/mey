"use client";

import SeatMandalaTabs from "./SeatMandalaTabs";

/**
 * The academy's mandala seat tabs — learning, catalogue, drills,
 * rank, cohort — opening on the lightning mandala from /dashboard.
 */
export const ACADEMY_TABS = [
  { value: "learning", element: "sun" as const, label: "Learning", href: "/dashboard" },
  { value: "courses", element: "air" as const, label: "Courses", href: "/courses" },
  { value: "drills", element: "water" as const, label: "Drills", href: "/practice" },
  { value: "rank", element: "sky" as const, label: "Rank", href: "/certificates" },
  { value: "cohort", element: "earth" as const, label: "Cohort", href: "/cohort" },
];

export default function AcademyTabs() {
  return <SeatMandalaTabs label="Academy seats" tabs={ACADEMY_TABS} selectorHref="/academy" />;
}
