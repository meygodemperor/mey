import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { MeyPageHeader } from "@meymatrix/ui";
import type { CitadelData } from "@/lib/board-types";
import { getCitadelData } from "@/lib/server-data";
import MirrorSync from "./MirrorSync";
import SeatTabs from "./seat/SeatTabs";

/** Load the citadel or bounce to login (the proxy guards these routes;
 * this covers a signed-in user with no home profile). */
export async function loadCitadel(): Promise<CitadelData> {
  const data = await getCitadelData();
  if (!data) redirect("/login");
  return data;
}

/** Standard seat page frame: mandala tabs card + page header + content. */
export function SeatPage({
  data,
  eye,
  kicker,
  title,
  description,
  children,
}: {
  data: CitadelData;
  eye: "sky" | "earth" | "sun" | "fire" | "water" | "abyss" | "air" | "lightning";
  kicker: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pt-4 pb-28 sm:px-6 sm:pb-16">
      <SeatTabs />
      <MirrorSync readings={data.readings} tasks={data.tasks} />
      <MeyPageHeader eye={eye} kicker={kicker} title={title} description={description} />
      {children}
    </div>
  );
}
