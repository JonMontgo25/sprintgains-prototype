import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { fmtLong } from "@/lib/dates";
import { getActivities, getGoals, getOpenSprint, hasAnySprint, sprintDay, sprintState, userToday } from "@/lib/data";
import { ActivityBlock } from "@/components/ActivityBlock";
import { Goals } from "@/components/Goals";

export default async function Dashboard() {
  const user = await requireUser();
  const today = await userToday();
  const sprint = await getOpenSprint(user.id);

  if (!sprint) {
    if (!(await hasAnySprint(user.id))) redirect("/plan");
    return (
      <div className="stack">
        <h1>Hi {user.firstname}</h1>
        <div className="card callout">
          <p>Your last sprint and its retro are complete.</p>
          <Link className="btn primary" href="/plan">Plan your next sprint</Link>
        </div>
      </div>
    );
  }

  const [goals, activities] = await Promise.all([getGoals(sprint.sprint_id), getActivities(sprint.sprint_id)]);
  const state = sprintState(sprint, today);
  const dayInfo = sprintDay(sprint, today);
  const shownDate = state === "upcoming" ? sprint.start_date : today;
  const shown = activities.filter((a) => a.scheduled_date === shownDate);
  const ret = encodeURIComponent("/");

  return (
    <div className="stack">
      <div className="dash-head">
        <h1>{state === "upcoming" ? "Your sprint starts soon" : `Today, ${fmtLong(today)}`}</h1>
        <p className="muted">
          {sprint.sprint_name}
          {dayInfo && <> · Day {dayInfo.day} of 14, {dayInfo.left} {dayInfo.left === 1 ? "day" : "days"} left</>}
        </p>
      </div>

      {state === "ended" && (
        <div className="card callout warn">
          <p>Your sprint ended on {fmtLong(sprint.end_date)}. Time to look back on it.</p>
          <Link className="btn primary" href="/retro">{sprint.retro_started_at ? "Continue your retro" : "Do your retro"}</Link>
        </div>
      )}
      {state === "active" && today === sprint.end_date && (
        <div className="card callout">
          <p>It&apos;s the last day of your sprint. You can begin your retro whenever you&apos;re ready.</p>
          <Link className="btn" href="/retro">Go to Retro</Link>
        </div>
      )}

      {state === "upcoming" && (
        <p className="callout card">Your sprint starts on <strong>{fmtLong(sprint.start_date)}</strong>. Here&apos;s your first day.</p>
      )}

      {state !== "ended" && (
        <section className="today">
          <h2>{state === "upcoming" ? "First day's activities" : "Today's activities"}</h2>
          {shown.length === 0 ? (
            <p className="card rest">Rest day. Nothing planned{state === "upcoming" ? " for the first day" : " today"}.</p>
          ) : (
            <div className="today-grid">
              {shown.map((a) => (
                <ActivityBlock key={a.activity_id} a={a} large logHref={state === "active" ? `/activities/${a.activity_id}/log?from=${ret}` : undefined} />
              ))}
            </div>
          )}
        </section>
      )}

      <Goals goals={goals} compact />
      <p className="muted small">
        <Link className="tap" href="/sprint">See the whole sprint →</Link>
      </p>
    </div>
  );
}
