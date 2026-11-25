"use client";

import { useRouter } from "next/navigation";
import { useMeyAuth } from "@meygod/auth";
import { MeyWordmark, MeyCultEye } from "@meycult/core";

/**
 * MeyAppFooter — quiet closer. Left third: sigil over wordmark (links
 * home), centered in its column. Right: standing links (+ Logout when
 * signed in) and the legal line. No endpoint buttons — the nav owns those.
 */
export default function MeyAppFooter() {
  const router = useRouter();
  const { user, signOut } = useMeyAuth();

  async function logout() {
    await signOut();
    router.replace("/");
    router.refresh();
  }

  return (
    <footer className="relative z-10 border-t border-line/10 bg-gradient-to-b from-transparent to-black px-6 pb-36 pt-12 sm:py-12">
      <div className="mx-auto flex w-full max-w-[1200px] flex-col items-center gap-8 sm:flex-row sm:items-start">
        <div className="flex flex-col items-center gap-3 sm:w-1/3">
          <a
            href="/"
            aria-label="MeyCult home"
            className="flex items-center justify-center gap-4"
          >
            <span className="w-1/3 max-w-[96px]">
              <MeyCultEye fluid label="MeyCult watchful eye" />
            </span>
            <span className="flex flex-col items-center">
              <span className="text-5xl">
                <MeyWordmark />
              </span>
              <span
                aria-hidden="true"
                className="-mt-2 inline-block -rotate-2 whitespace-nowrap px-2 py-0.5 text-xs font-bold uppercase tracking-[0.2em]"
                style={{
                  fontFamily: "var(--font-heading)",
                  background: "#ffe600",
                  color: "#1a0b0b",
                  border: "2px solid #1a0b0b",
                  boxShadow: "2px 2px 0 #1a0b0b",
                }}
              >
                Fortune from Prophecy
              </span>
            </span>
          </a>
        </div>

        <div className="flex flex-col items-center justify-end gap-6 sm:w-2/3 sm:items-end sm:self-stretch sm:text-right">
          <div className="flex items-center gap-6">
            {user && (
              <button
                type="button"
                onClick={logout}
                className="text-xs uppercase tracking-wider text-text-muted hover:text-text"
              >
                Logout
              </button>
            )}
            <a
              href="/whitepaper"
              className="text-xs uppercase tracking-wider text-text-muted hover:text-text"
            >
              Whitepaper
            </a>
            <a
              href="/bazaar/unveil"
              className="text-xs uppercase tracking-wider text-text-muted hover:text-text"
            >
              Unveil
            </a>
          </div>

          <p className="text-xs text-text-muted">
            &copy; 2026 <MeyWordmark />. This is a work in progress. Built in public.
          </p>
        </div>
      </div>
    </footer>
  );
}
