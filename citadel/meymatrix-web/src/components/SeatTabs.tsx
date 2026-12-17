/**
 * The seat tab strips — one lightning-origin MeyMandalaTabs per
 * multi-shelf seat. The seat root route is the selector page where
 * the mandala opens; each eye routes to its own shelf page.
 */
import SeatMandalaTabs from "./SeatMandalaTabs";

export function ProgrammesTabs() {
  return (
    <SeatMandalaTabs
      label="Programme shelves"
      selectorHref="/programmes"
      tabs={[
        { value: "library", element: "shadow", label: "Library", href: "/programmes/library" },
        { value: "stages", element: "wheel", label: "Stages", href: "/programmes/stages" },
      ]}
    />
  );
}

export function SkillsTabs() {
  return (
    <SeatMandalaTabs
      label="Skill shelves"
      selectorHref="/skills"
      tabs={[
        { value: "progression", element: "lightning", label: "Progression", href: "/skills/progression" },
        { value: "assessments", element: "cross", label: "Assessments", href: "/skills/assessments" },
      ]}
    />
  );
}

export function PracticeTabs() {
  return (
    <SeatMandalaTabs
      label="Practice shelves"
      selectorHref="/practice"
      tabs={[
        { value: "log", element: "abyss", label: "Log", href: "/practice/log" },
        { value: "trends", element: "tree", label: "Trends", href: "/practice/trends" },
      ]}
    />
  );
}
