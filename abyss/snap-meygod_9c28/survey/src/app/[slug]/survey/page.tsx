import { SurveyRunner } from "./SurveyRunner";

export default async function SurveyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <SurveyRunner slug={slug} />;
}
