"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MeyButton, MeyCard, MeyInput, MeyLabel, MeyPageHeader } from "@meymatrix/ui";

export default function VerifyPage() {
  const router = useRouter();
  const [code, setCode] = useState("");
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6 px-4 py-10 sm:px-6">
      <MeyPageHeader
        eye="quill"
        kicker="Public verification"
        title="Verify a certificate"
        description={<p>Enter the code printed on a MeyLearn certificate (for example MLRN-XXXXXX).</p>}
      />
      <MeyCard>
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            const c = code.trim().toUpperCase();
            if (c) router.push(`/verify/${encodeURIComponent(c)}`);
          }}
        >
          <div className="flex flex-col gap-1.5">
            <MeyLabel htmlFor="verify-code">Verification code</MeyLabel>
            <MeyInput
              id="verify-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="MLRN-XXXXXX"
              autoComplete="off"
            />
          </div>
          <MeyButton type="submit" disabled={!code.trim()}>
            Verify
          </MeyButton>
        </form>
      </MeyCard>
    </div>
  );
}
