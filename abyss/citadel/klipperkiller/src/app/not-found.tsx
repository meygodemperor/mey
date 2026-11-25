import { MeyEmpty } from "@meymatrix/ui";

export default function NotFound() {
  return (
    <div className="kk-section">
      <MeyEmpty
        element="style"
        title="This panel is blank"
        description="That page doesn't exist. Head back to the hero."
        action={
          <a
            href="/"
            className="inline-flex rounded-lg bg-primary px-5 py-2.5 text-sm font-bold uppercase tracking-[0.12em] text-primary-foreground"
          >
            Return home
          </a>
        }
      />
    </div>
  );
}
