import { Suspense } from "react";
import PrototypeShell from "@/components/PrototypeShell";
import AuthForm from "@/components/AuthForm";

export default function LoginPage() {
  return (
    <PrototypeShell>
      <div className="gp-container grid max-w-xl gap-6 pt-10">
        <div>
          <p className="gp-kicker">Account</p>
          <h1 className="gp-h1">Log in</h1>
          <p className="gp-lede">
            The shared Mey account — the same login as MeyAvatar. Your runs save under it.
          </p>
        </div>
        <Suspense>
          <AuthForm mode="login" />
        </Suspense>
      </div>
    </PrototypeShell>
  );
}
