import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { fmtRange } from "@/lib/dates";
import { getActivities, getCompletedSprints, getGoals, stats } from "@/lib/data";

export const metadata = { title: "Past sprints · SprintGains" };

export default async function HistoryPage() {
  const user = await requireUser();
  const sprints = await getCompletedSprints(user.id);
  const rows = await Promise.all(
    sprints.map(async (s) => {
      const [goals, acts] = await Promise.all([getGoals(s.sprint_id), getActivities(s.sprint_id)]);
      return { s, goals, st: stats(acts) };
    }),
  );

  return (
    <div className="stack">
      <h1>Past sprints</h1>
      {rows.length === 0 && <p className="card muted">No completed sprints yet. A sprint shows up here once its retro is finished.</p>}
      {rows.map(({ s, goals, st }) => (
        <div key={s.sprint_id} className="card history-item">
          <div className="history-head">
            <h2>{s.sprint_name}</h2>
            <span className="muted">{fmtRange(s.start_date, s.end_date)}</span>
          </div>
          <ul className="small">{goals.map((g) => <li key={g.sprint_goal_id}>{g.goal_text}</li>)}</ul>
          <p className="small">
            <span className="chip r-success">{st.pct.success}% success</span> <span className="chip r-partial_success">{st.pct.partial_success}% partial</span>{" "}
            <span className="chip r-failure">{st.pct.failure}% failed</span> <span className="chip r-none">{st.count.none} not logged</span>
          </p>
          <p className="row small">
            <Link className="btn small" href={`/sprints/${s.sprint_id}`}>Calendar</Link>
            <Link className="btn small" href={`/sprints/${s.sprint_id}/retro`}>Retro notes</Link>
          </p>
        </div>
      ))}
    </div>
  );
}
