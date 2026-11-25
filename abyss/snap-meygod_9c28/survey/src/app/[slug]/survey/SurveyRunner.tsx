"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { SurveyWizard, type SurveyAnswers } from "@meygod/core";
import { getSurvey } from "@/surveys/registry";
import { GiftPayment } from "@/components/GiftPayment";
import { submitSurvey } from "@/lib/actions";

function WizardInner({ slug }: { slug: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const bundle = getSurvey(slug);
  if (!bundle) return <p className="text-center text-text-muted py-16">No such survey.</p>;

  const guest = params.get("guest") ?? "";
  const attending = params.get("attending");

  if (attending === "no") {
    return (
      <main className="relative z-10 mx-auto max-w-xl px-5 py-24 text-center">
        <h1 className="section-title">Marked, {guest || "hero"}</h1>
        <p className="section-subtitle">Your No is written. The crawl will miss you.</p>
        <button
          type="button"
          onClick={() => {
            // TODO(BACKEND): upsert attending=false.
            router.push(`/${slug}?submitted=1&guest=${encodeURIComponent(guest)}`);
          }}
          className="underline text-accent text-sm"
        >
          Leave your mark in the feed
        </button>
      </main>
    );
  }

  const finish = (answers: SurveyAnswers) => {
    // Best-effort submit (pre-migration dev has no tables), then home.
    submitSurvey(slug, guest, answers).catch(() => {});
    router.push(`/${slug}?submitted=1&guest=${encodeURIComponent(guest)}`);
  };

  return (
    <main className="relative z-10 mx-auto max-w-2xl px-5 py-16">
      <SurveyWizard
        survey={bundle.survey}
        steps={bundle.steps}
        draftKey={`survey:${slug}:${guest || "anon"}:v1`}
        excludeSelf={guest}
        godWord={bundle.survey.hero.godWord}
        stepExtras={
          bundle.survey.fund
            ? { gift: <GiftPayment campaignId={slug} currency={bundle.survey.fund.currency} guest={guest} /> }
            : undefined
        }
        onFinish={finish}
      />
    </main>
  );
}

export function SurveyRunner({ slug }: { slug: string }) {
  return (
    <Suspense>
      <WizardInner slug={slug} />
    </Suspense>
  );
}
