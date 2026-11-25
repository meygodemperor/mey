import { Suspense } from "react";
import PrototypeShell from "@/components/PrototypeShell";
import AuthForm from "@/components/AuthForm";

export default function SignupPage() {
  return (
    <PrototypeShell>
      <div className="gp-container grid max-w-xl gap-6 pt-10">
        <div>
          <p className="gp-kicker">Account</p>
          <h1 className="gp-h1">Create account</h1>
          <p className="gp-lede">One Mey account, every enterprise. Confirm by email, then forge.</p>
        </div>
        <Suspense>
          <AuthForm mode="signup" />
        </Suspense>
      </div>
    </PrototypeShell>
  );
}
