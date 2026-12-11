import { Workbench } from "@/components/Workbench";

/**
 * MeyCode — round-7 loop-test recreation of the VS Code web editor,
 * rebuilt entirely from @meymatrix/ui components + the darkplus pack.
 * Front-end only; the editor chrome is the deliverable being proven.
 */
export default function Page() {
  return (
    <div className="h-[100dvh]">
      <Workbench />
    </div>
  );
}
