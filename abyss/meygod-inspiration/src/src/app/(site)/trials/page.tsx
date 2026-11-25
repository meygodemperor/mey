import { redirect } from "next/navigation";

/** /trials IS /trials/power — one page, one spell (sun+earth+sun).
 * The redirect keeps a single meaning; the registry entry for /trials
 * remains as the canonical alias record. */
export default function TrialsPage() {
  redirect("/trials/power");
}
