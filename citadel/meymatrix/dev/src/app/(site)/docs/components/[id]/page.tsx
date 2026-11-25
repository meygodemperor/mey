import { notFound } from "next/navigation";
import { MEYMATRIX_EXPLORER } from "@meymatrix/ui/explorer";
import { ComponentDocs } from "@/components/component-docs";

export function generateStaticParams() {
  return MEYMATRIX_EXPLORER.map((e) => ({ id: e.id }));
}

export default async function ComponentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!MEYMATRIX_EXPLORER.some((e) => e.id === id)) notFound();
  return <ComponentDocs id={id} />;
}
