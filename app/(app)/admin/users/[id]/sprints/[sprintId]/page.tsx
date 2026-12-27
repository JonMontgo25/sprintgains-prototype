import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getUser } from "@/lib/admin";
import { fmt, fmtRange, sprintDays } from "@/lib/dates";
import { getActivities, getGoals, getSprint } from "@/lib/data";
import { ActivityBlock } from "@/components/ActivityBlock";
import { Goals } from "@/components/Goals";

/** Read-only. The user's personal notes and retro notes are left out on purpose. */
export default async function AdminSprintPage({ params }: { params: Promise<{ id: string; sprintId: string }> }) {
  await requireAdmin();
  const { id, sprintId } = await params;
  const user = await getUser(id);
  const sprint = user && (await getSprint(user.user_id, sprintId));
  if (!sprint) notFound();
  const [goals, activities] = await Promise.all([getGoals(sprint.sprint_id), getActivities(sprint.sprint_id)]);
  const days = sprintDays(sprint.start_date).filter((d) => activities.some((a) => a.scheduled_date === d));

  return (
    <div className="stack">
      <div>
        <p className="small"><Link href={`/admin/users/${user.user_id}`}>← {user.firstname} {user.lastname}</Link></p>
        <h1>{sprint.sprint_name}</h1>
        <p className="muted">{fmtRange(sprint.start_date, sprint.end_date)}{sprint.completed_at && " · Complete"}</p>
      </div>
      <Goals goals={goals} compact />
      {days.length === 0 && <p className="card muted">No activities planned.</p>}
      {days.map((d) => (
        <section key={d} className="stack">
          <h2>{fmt(d)}</h2>
          {activities.filter((a) => a.scheduled_date === d).map((a) => <ActivityBlock key={a.activity_id} a={a} />)}
        </section>
      ))}
    </div>
  );
}
