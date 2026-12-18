"use client";

import { MeyButton, MeyCard } from "@meymatrix/ui";
import { useMeyPwa } from "@meymatrix/pwa/react";
import { useMeySession } from "@meymatrix/auth/react";
import ModeSwitcher from "./ModeSwitcher";
import { SITE } from "@/lib/site";

/**
 * SettingsPanel — mode and install controls, deliberately OUTSIDE the
 * axial nav (owner rule: the nav row carries eyes only).
 */
export function SettingsPanel() {
  const { canInstall, install } = useMeyPwa();
  const { user, signOut } = useMeySession();

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      <MeyCard className="p-6 sm:p-8">
        <p className="gw-kicker">Account</p>
        <h2 className="mt-3 font-heading text-2xl font-bold">Your seat.</h2>
        {user ? (
          <>
            <p className="mt-2 text-sm leading-relaxed text-gw-dim">
              Signed in as {user.email} — one account across every Mey app.
            </p>
            <div className="mt-5">
              <MeyButton variant="outline" onClick={() => void signOut()}>
                Sign out
              </MeyButton>
            </div>
          </>
        ) : (
          <>
            <p className="mt-2 text-sm leading-relaxed text-gw-dim">
              One account across every Mey app — sign in once, you&apos;re in everywhere.
            </p>
            <div className="mt-5">
              <MeyButton href="/login">Log in</MeyButton>
            </div>
          </>
        )}
      </MeyCard>

      <MeyCard className="p-6 sm:p-8">
        <p className="gw-kicker">Appearance</p>
        <h2 className="mt-3 font-heading text-2xl font-bold">Void or dawn.</h2>
        <p className="mt-2 text-sm leading-relaxed text-gw-dim">
          The way pack in its two registers: the void at night, bone-paper dawn by day.
          Your choice is remembered on this device.
        </p>
        <div className="mt-5">
          <ModeSwitcher />
        </div>
      </MeyCard>

      <MeyCard className="p-6 sm:p-8">
        <p className="gw-kicker">Install</p>
        <h2 className="mt-3 font-heading text-2xl font-bold">Carry the gate.</h2>
        <p className="mt-2 text-sm leading-relaxed text-gw-dim">
          Install {SITE.name} as an app: it opens full-screen, works offline, and keeps
          the twelve one tap away.
        </p>
        <div className="mt-5">
          {canInstall ? (
            <MeyButton onClick={() => void install()}>Install app</MeyButton>
          ) : (
            <p className="m-0 text-sm text-gw-faint">
              Installation becomes available once the deployed build is served over
              HTTPS — or use your browser&apos;s “Add to Home Screen”.
            </p>
          )}
        </div>
      </MeyCard>

      <MeyCard className="p-6 sm:p-8">
        <p className="gw-kicker">About this app</p>
        <h2 className="mt-3 font-heading text-2xl font-bold">{SITE.name}</h2>
        <p className="mt-2 text-sm leading-relaxed text-gw-dim">
          {SITE.description} Interest signups on this device go to the founding-pool
          list; nothing here is a securities offering.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <MeyButton href="/deck" variant="outline">
            Pitch deck →
          </MeyButton>
          <MeyButton href="/fund" variant="ghost">
            The Fund →
          </MeyButton>
        </div>
      </MeyCard>
    </div>
  );
}

export default SettingsPanel;
