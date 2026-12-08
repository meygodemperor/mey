import { redirect } from "next/navigation";

/** /dev lands on the bench. */
export default function DevIndex() {
  redirect("/dev/manifest");
}
