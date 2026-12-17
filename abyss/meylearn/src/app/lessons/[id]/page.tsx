import LessonView from "@/components/LessonView";
import { requireSeat } from "@/lib/server-data";

export default async function LessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user } = await requireSeat();
  return <LessonView lessonId={id} currentUserId={user.id} />;
}
