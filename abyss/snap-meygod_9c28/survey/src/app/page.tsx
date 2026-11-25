import { BrandName } from "@meygod/core";
import { SURVEY_SLUGS, getSurvey } from "@/surveys/registry";
import { StoneLink } from "@/components/ui";
export default function SurveyIndex() {
  return (
    <main className="relative z-10 mx-auto max-w-2xl px-5 py-16">
      <div className="flex flex-col items-center text-center">
        <BrandName className="text-4xl sm:text-5xl" />
        <h1 className="section-title mt-6">Surveys of the faith</h1>
        <p className="section-subtitle">Speak, hero — every answer a spell.</p>
      </div>
      <div className="flex flex-col gap-4">
        {SURVEY_SLUGS.map((slug) => {
          const b = getSurvey(slug);
          if (!b) return null;
          return (
            <div key={slug} className="rounded-2xl border border-line bg-black/30 p-6">
              <h2 className="font-heading uppercase tracking-[0.12em] text-xl">{b.survey.title}</h2>
              {b.survey.description && (
                <p className="text-sm text-text-muted mt-2">{b.survey.description}</p>
              )}
              <div className="mt-4">
                <StoneLink href={`/${slug}`}>Open the survey</StoneLink>
              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
}
