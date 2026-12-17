import { redirect } from "next/navigation";

/** The board is home (`/`); /dashboard remains as the seat start URL. */
export default function DashboardPage() {
  redirect("/");
}
