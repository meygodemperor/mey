"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { MeyButton, MeyInput, MeyLabel } from "@meymatrix/ui";

export default function VerifyForm() {
  const router = useRouter();
  const [code, setCode] = useState("");

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const clean = code.trim().toUpperCase();
    if (clean) router.push(`/verify/${encodeURIComponent(clean)}`);
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <MeyLabel htmlFor="verify-code">Credential code</MeyLabel>
        <MeyInput
          id="verify-code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="MSSP-XXXXXX"
          autoComplete="off"
          spellCheck={false}
        />
      </div>
      <MeyButton type="submit" disabled={!code.trim()}>
        Verify credential
      </MeyButton>
    </form>
  );
}
