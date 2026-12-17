import { NextResponse } from "next/server";
import { sessionProfile, svc } from "@/lib/session";
import { setTaskDone, HouseError } from "@/lib/server-mutations";

/** POST /api/tasks — mark a housekeeping task done/queued (keeper or assignee). */
export async function POST(req: Request) {
  const me = await sessionProfile();
  if (!me) return NextResponse.json({ error: "sign in first" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { task_id?: string; done?: boolean };
  const taskId = body.task_id ?? "";
  if (!taskId) return NextResponse.json({ error: "task_id is required" }, { status: 400 });
  const { data: task } = await svc()
    .from("meycitadel_housekeeping_tasks")
    .select("assignee_id")
    .eq("id", taskId)
    .maybeSingle();
  if (!task) return NextResponse.json({ error: "task not found" }, { status: 404 });
  const assignee = (task as { assignee_id: string | null }).assignee_id;
  if (me.profile.kind !== "keeper" && assignee !== me.profile.id) {
    return NextResponse.json({ error: "only the keeper or the assignee closes a task" }, { status: 403 });
  }
  try {
    await setTaskDone({ taskId, done: body.done === true });
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof HouseError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
}
