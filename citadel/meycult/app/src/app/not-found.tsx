import { MeyEmpty } from "@meygod/ui";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-6 py-24">
      <MeyEmpty
        title="Nothing here yet"
        description="This corner of the cult is still unbuilt."
        action={<a href="/">Return to the cult</a>}
      />
    </div>
  );
}
