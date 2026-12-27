import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { fmtStamp, getUser } from "@/lib/admin";
import { fmtRange } from "@/lib/dates";
import { getActivities, getCompletedSprints, getOpenSprint, sprintDay, Sprint, sprintState, stats, userTimezone, userToday } from "@/lib/data";
import { EmailForm, PasswordForm } from "./AccountForms";

export default async function AdminUserPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const user = await getUser((await params).id);
  if (!user) notFound();
  const [tz, today, open, past] = await Promise.all([userTimezone(), userToday(), getOpenSprint(user.user_id), getCompletedSprints(user.user_id)]);
  const withStats = async (s: Sprint) => ({ s, st: stats(await getActivities(s.sprint_id)) });
  const [current, finished] = await Promise.all([open && withStats(open), Promise.all(past.map(withStats))]);
  const state = open && sprintState(open, today);
  const day = open && sprintDay(open, today);

  const row = ({ s, st }: { s: Sprint; st: ReturnType<typeof stats> }, note?: string) => (
    <div key={s.sprint_id} className="card history-item">
      <div className="history-head">
        <h3>{s.sprint_name}</h3>
        <span className="muted small">{fmtRange(s.start_date, s.end_date)}{note && ` · ${note}`}</span>
      </div>
      <p className="small">
        <span className="chip r-success">{st.count.success} success</span> <span className="chip r-partial_success">{st.count.partial_success} partial</span>{" "}
        <span className="chip r-failure">{st.count.failure} failed</span> <span className="chip r-none">{st.count.none} not logged</span>
      </p>
      <p><Link className="btn small" href={`/admin/users/${user.user_id}/sprints/${s.sprint_id}`}>View activities</Link></p>
    </div>
  );

  return (
    <div className="stack">
      <div>
        <h1>{user.firstname} {user.lastname}</h1>
        <p className="muted">{user.email}</p>
        <p className="muted small">
          Joined {fmtStamp(user.created_date, tz)} · Last active {fmtStamp(user.last_seen_at, tz)} · {user.logged} of {user.planned} planned activities logged
        </p>
      </div>

      <h2>Current sprint</h2>
      {current ? (
        row(current, day ? `Day ${day.day} of 14` : state === "upcoming" ? "Not started yet" : "Ended, retro not finished")
      ) : (
        <p className="card muted">No current sprint.</p>
      )}

      <h2>Past sprints</h2>
      {finished.length === 0 ? <p className="card muted">No finished sprints yet.</p> : finished.map((f) => row(f))}

      <h2>Account</h2>
      <div className="account-forms">
        <EmailForm userId={user.user_id} email={user.email} />
        <PasswordForm userId={user.user_id} />
      </div>
    </div>
  );
}
