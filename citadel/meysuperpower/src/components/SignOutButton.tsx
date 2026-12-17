"use client";

import { useRouter } from "next/navigation";
import { MeyButton } from "@meymatrix/ui";
import { signOut } from "@meymatrix/auth/client";

export default function SignOutButton() {
  const router = useRouter();
  return (
    <MeyButton
      size="sm"
      variant="outline"
      onClick={async () => {
        await signOut();
        router.push("/");
        router.refresh();
      }}
    >
      Sign out
    </MeyButton>
  );
}
