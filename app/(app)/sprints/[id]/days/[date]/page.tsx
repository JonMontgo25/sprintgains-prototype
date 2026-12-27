import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { addDays, fmtLong, isISODate } from "@/lib/dates";
import { canEditPlan, canLog, copyItems, getActivities, getActivityTypes, getSprint, userToday } from "@/lib/data";
import { deleteActivityAction } from "@/app/actions";
import { ActivityBlock } from "@/components/ActivityBlock";
import { CopyButton } from "@/components/CopyButton";
import { ConfirmSubmit } from "@/components/ConfirmSubmit";
import { AddActivityForm } from "./AddActivityForm";

export default async function DayPage({ params }: { params: Promise<{ id: string; date: string }> }) {
  const { id, date } = await params;
  const user = await requireUser();
  const sprint = await getSprint(user.id, id);
  if (!sprint || !isISODate(date) || date < sprint.start_date || date > sprint.end_date) notFound();
  const today = await userToday();
  const all = await getActivities(sprint.sprint_id);
  const activities = all.filter((a) => a.scheduled_date === date);
  const editable = canEditPlan(sprint, today);
  const loggable = canLog(sprint, { scheduled_date: date }, today);
  const here = encodeURIComponent(`/sprints/${sprint.sprint_id}/days/${date}`);
  const copy = { sprintId: sprint.sprint_id, start: sprint.start_date, items: copyItems(all) };
  const prev = addDays(date, -1);
  const next = addDays(date, 1);

  return (
    <div className="stack">
      <p className="small"><Link className="tap" href={`/sprints/${sprint.sprint_id}`}>← Back to {sprint.sprint_name}</Link></p>
      <div className="day-head">
        <h1>{fmtLong(date)}{date === today && <span className="today-tag">Today</span>}</h1>
        <div className="row">
          {prev >= sprint.start_date && <Link className="btn small" href={`/sprints/${sprint.sprint_id}/days/${prev}`}>← Previous day</Link>}
          {next <= sprint.end_date && <Link className="btn small" href={`/sprints/${sprint.sprint_id}/days/${next}`}>Next day →</Link>}
        </div>
      </div>

      {!loggable && !sprint.completed_at && !editable && <p className="muted">This day is in the future, so it&apos;s view only.</p>}
      {editable && <p className="muted">This sprint hasn&apos;t started, so you can still change this day&apos;s plan.</p>}
      {sprint.completed_at && <p className="muted">This sprint is complete, so it&apos;s view only.</p>}

      {activities.length === 0 && <p className="card rest">Rest day. No activities planned.</p>}
      <div className="stack">
        {activities.map((a) => (
          <ActivityBlock key={a.activity_id} a={a} showNotes logHref={loggable ? `/activities/${a.activity_id}/log?from=${here}` : undefined}>
            {editable && (
              <>
                <Link className="btn small" href={`/activities/${a.activity_id}/edit`}>Edit</Link>
                <CopyButton {...copy} source={{ kind: "activity", id: a.activity_id }}>Copy</CopyButton>
                <form action={deleteActivityAction}>
                  <input type="hidden" name="activityId" value={a.activity_id} />
                  <ConfirmSubmit message={`Delete "${a.activity_name}" from your plan?`}>Delete</ConfirmSubmit>
                </form>
              </>
            )}
          </ActivityBlock>
        ))}
      </div>

      {editable && activities.length > 0 && (
        <div className="row copy-row"><CopyButton {...copy} source={{ kind: "day", date }}>Copy this day</CopyButton></div>
      )}

      {editable && activities.length < 2 && (
        <AddActivityForm sprintId={sprint.sprint_id} date={date} types={await getActivityTypes()} />
      )}
    </div>
  );
}
