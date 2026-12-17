import type { Metadata } from "next";
import { MeyPageHeader } from "@meymatrix/ui";
import ClassesBoard from "@/components/ClassesBoard";
import { getBays, getClasses, getEnrolments, getMembers } from "@/lib/data";

export const metadata: Metadata = { title: "Classes" };

export default async function ClassesPage() {
  const [classes, enrolments, members, bays] = await Promise.all([
    getClasses(),
    getEnrolments(),
    getMembers(),
    getBays(),
  ]);
  const bayName = Object.fromEntries(bays.map((b) => [b.id, b.name]));

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-10 px-6 pb-20">
      <MeyPageHeader
        kicker="Fire — the academy"
        title="Classes"
        description={
          <p>
            Small classes, real fixes. Every seat writes to the workshop register in
            Supabase, so an enrolment you make here is still on the board after a reload.
          </p>
        }
      />
      <ClassesBoard classes={classes} enrolments={enrolments} members={members} bayName={bayName} />
    </div>
  );
}
