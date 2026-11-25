import { SURVEY, STEPS, CARS, MOCK_FEED, MOCK_RAISED, BARS } from "./jedi-master-keagon";

export interface SurveyBundle {
  slug: string;
  survey: typeof SURVEY;
  steps: typeof STEPS;
  cars: typeof CARS;
  feed: typeof MOCK_FEED;
  raised: number;
  bars: typeof BARS;
}

const REGISTRY: Record<string, SurveyBundle> = {
  "jedi-master-keagon": {
    slug: "jedi-master-keagon",
    survey: SURVEY,
    steps: STEPS,
    cars: CARS,
    feed: MOCK_FEED,
    raised: MOCK_RAISED,
    bars: BARS,
  },
};

export const SURVEY_SLUGS = Object.keys(REGISTRY);

export function getSurvey(slug: string): SurveyBundle | undefined {
  return REGISTRY[slug];
}
