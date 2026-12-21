/**
 * SkillsTabs — the Skills mandala as its own selector page. Reads the
 * signed-in user's Skills mandala from the local mirror (synced from
 * Supabase): its type is the origin, each seated word is a tab riding
 * its eye, and picking a word routes to that word's slug page.
 */
"use client";

import { useMemo } from "react";
import { useMeyStoreRows } from "@meymatrix/pwa/react";
import { mandalaEyes, meyMandalaStore } from "@/lib/mandala";
import SeatMandalaTabs, { type SeatMandalaTabDef } from "@/components/seat/SeatMandalaTabs";
import SeatSlugHeader from "@/components/seat/SeatSlugHeader";

export function slugifyWord(word: string): string {
  return word
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-");
}

/** The user's Skills mandala row (title match, case-insensitive). */
export function useSkillsMandala() {
  const rows = useMeyStoreRows(meyMandalaStore);
  const mandala = useMemo(
    () =>
      rows === null
        ? null
        : (rows.find((m) => m.title.trim().toLowerCase() === "skills") ?? null),
    [rows],
  );
  return { rows, mandala };
}

/** Every seated word of the Skills mandala, in mandala order. */
export function skillsWordEntries(mandala: { type: "sun" | "lightning" | "way"; words: Partial<Record<string, string>> }) {
  return mandalaEyes(mandala.type)
    .map((eye) => ({ eye, word: mandala.words[eye] }))
    .filter((e): e is { eye: (typeof e)["eye"]; word: string } => Boolean(e.word?.trim()));
}

/**
 * The Skills mandala tabs on their own — card on depth-3 word pages,
 * full selector on /evolve/skills (SeatMandalaTabs derives which from
 * the pathname). Any mandala tab beyond the first depth carries its
 * parent mandala's tab bar at the top; this is that bar for Skills words.
 */
export function SkillsMandalaTabs() {
  const { mandala } = useSkillsMandala();

  const tabs = useMemo<SeatMandalaTabDef[]>(() => {
    if (!mandala) return [];
    return skillsWordEntries(mandala).map(({ eye, word }) => ({
      value: slugifyWord(word),
      element: eye,
      label: word,
      href: `/evolve/skills/${slugifyWord(word)}`,
    }));
  }, [mandala]);

  if (!mandala || tabs.length === 0) return null;

  return (
    <SeatMandalaTabs
      label="Skills mandala"
      selectorHref="/evolve/skills"
      tabs={tabs}
    />
  );
}

export default function SkillsTabs() {
  const { rows, mandala } = useSkillsMandala();

  // Tab select always at the top: section eye (abyss) first, then Skills (sun).
  const header = (
    <SeatSlugHeader
      title="Skills"
      centerHref="/evolve"
      eyes={[
        { element: "abyss", label: "Evolve", href: "/evolve" },
        { element: "sun", label: "Skills", href: "/evolve/skills" },
      ]}
      prev={{ label: "Tools", href: "/evolve/tools" }}
      next={{ label: "Tools", href: "/evolve/tools" }}
    />
  );

  if (rows === null) {
    return (
      <>
        {header}
        <section className="av-section-tight">
          <div className="av-container">
            <p className="av-body">Opening skills…</p>
          </div>
        </section>
      </>
    );
  }

  if (!mandala) {
    return (
      <>
        {header}
        <section className="av-section-tight">
          <div className="av-container">
            <p className="av-body">No Skills mandala yet — seat one in Enlighten first.</p>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      {header}
      <SkillsMandalaTabs />
    </>
  );
}
