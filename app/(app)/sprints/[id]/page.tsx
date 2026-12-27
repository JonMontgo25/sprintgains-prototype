import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { addDays, fmt, fmtRange, sprintDays } from "@/lib/dates";
import { canEditPlan, copyItems, getActivities, getGoals, getSprint, sprintDay, sprintState, userToday } from "@/lib/data";
import { ActivityChip } from "@/components/ActivityBlock";
import { CopyButton } from "@/components/CopyButton";
import { Goals } from "@/components/Goals";

export default async function SprintPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const sprint = await getSprint(user.id, id);
  if (!sprint) notFound();
  const today = await userToday();
  const [goals, activities] = await Promise.all([getGoals(sprint.sprint_id), getActivities(sprint.sprint_id)]);
  const state = sprintState(sprint, today);
  const info = sprintDay(sprint, today);
  const weekTwo = addDays(sprint.start_date, 7);
  const copy = { sprintId: sprint.sprint_id, start: sprint.start_date, items: copyItems(activities) };

  return (
    <div className="stack">
      <div>
        <h1>{sprint.sprint_name}</h1>
        <p className="muted">
          {fmtRange(sprint.start_date, sprint.end_date)}
          {state === "completed" && " · Complete"}
          {state === "upcoming" && " · Not started yet. You can change the plan until it starts."}
          {info && ` · Day ${info.day} of 14`}
          {state === "ended" && " · Ended, retro not finished"}
        </p>
      </div>
      <Goals goals={goals} />
      {canEditPlan(sprint, today) && activities.length > 0 && (
        <div className="row copy-row">
          {activities.some((a) => a.scheduled_date < weekTwo) && <CopyButton {...copy} source={{ kind: "week", week: 1 }}>Copy week 1 to week 2</CopyButton>}
          {activities.some((a) => a.scheduled_date >= weekTwo) && <CopyButton {...copy} source={{ kind: "week", week: 2 }}>Copy week 2 to week 1</CopyButton>}
        </div>
      )}
      <div className="calendar">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="cal-head">{d}</div>)}
        {sprintDays(sprint.start_date).map((d) => {
          const list = activities.filter((a) => a.scheduled_date === d);
          return (
            <Link key={d} href={`/sprints/${sprint.sprint_id}/days/${d}`} className={`cal-day${d === today ? " today" : ""}${d < today ? " past" : ""}`}>
              <div className="cal-date">
                <span className="phone-only">{fmt(d, { weekday: "short" })}</span>
                {fmt(d, { month: "short", day: "numeric" })}
                {d === today && <span className="today-tag">Today</span>}
              </div>
              {list.length === 0 ? <span className="muted small">Rest</span> : list.map((a) => <ActivityChip key={a.activity_id} a={a} />)}
            </Link>
          );
        })}
      </div>
      <p className="legend small">
        <span className="chip r-success">Success</span> <span className="chip r-partial_success">Partial success</span>{" "}
        <span className="chip r-failure">Failed</span> <span className="chip r-none">Not logged</span>
      </p>
    </div>
  );
}
