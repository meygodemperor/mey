"use client";

/**
 * Footer account bar — sign-out, mode switch and settings live HERE,
 * never in the axial nav row (eyes-only law). Mode buttons carry
 * data-testid="mode-dark"/"mode-light" so design review can flip
 * modes deterministically.
 */
import { useRouter } from "next/navigation";
import Link from "next/link";
import { MeyButton, MeyIcon, useMeyMode } from "@meymatrix/ui";
import { signOut } from "@meymatrix/auth/client";
import { SITE } from "@/lib/site";

export default function AccountBar() {
  const router = useRouter();
  const { mode, setMode } = useMeyMode();
  const options = [
    { value: "dark" as const, label: "Blueprint", icon: "moon" as const },
    { value: "light" as const, label: "Draft", icon: "sun" as const },
  ];
  return (
    <footer className="flex flex-wrap items-center gap-3 px-6 py-6 text-sm">
      <p className="opacity-70">
        {SITE.name} — {SITE.tagline}
      </p>
      <div className="ms-auto flex flex-wrap items-center gap-2">
        <div
          role="group"
          aria-label="MeyParadise mode: blueprint dark or draft light"
          className="inline-flex w-fit items-center gap-1 border p-1"
          style={{
            borderColor: "var(--mey-line-strong)",
            background: "var(--mey-surface-muted)",
            borderRadius: "0.25rem",
          }}
        >
          {options.map((o) => {
            const active = mode === o.value;
            return (
              <button
                key={o.value}
                type="button"
                data-testid={`mode-${o.value}`}
                aria-pressed={active}
                aria-label={`${o.label} (${o.value} mode)`}
                onClick={() => setMode(o.value)}
                className="flex items-center gap-1.5 px-3 py-1.5 font-mono text-[0.68rem] font-bold tracking-[0.14em] uppercase transition"
                style={
                  active
                    ? { background: "var(--mey-accent)", color: "var(--mey-accent-ink)", borderRadius: "0.25rem" }
                    : { color: "var(--mey-text-muted)", borderRadius: "0.25rem" }
                }
              >
                <MeyIcon name={o.icon} size={14} />
                {o.label}
              </button>
            );
          })}
        </div>
        <Link href="/settings" className="font-mono text-[0.72rem] font-bold tracking-[0.14em] uppercase" style={{ color: "var(--mey-accent)" }}>
          Settings
        </Link>
        <MeyButton
          variant="ghost"
          size="sm"
          onClick={async () => {
            await signOut();
            router.push("/");
            router.refresh();
          }}
        >
          Sign out
        </MeyButton>
      </div>
    </footer>
  );
}
