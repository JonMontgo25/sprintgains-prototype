import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getOverview } from "@/lib/admin";
import { userTimezone } from "@/lib/data";

export default async function AdminOverviewPage() {
  await requireAdmin();
  const o = await getOverview(await userTimezone());

  return (
    <div className="stack">
      <h1>Usage overview</h1>
      <div className="tiles">
        <Link className="card tile" href="/admin/users">
          <span>Users</span>
          <strong>{o.users}</strong>
          <span className="muted small">{o.users_new} new in the last 7 days</span>
        </Link>
        <div className="card tile">
          <span>Active today</span>
          <strong>{o.active_today}</strong>
          <span className="muted small">{o.active_week} in the last 7 days</span>
        </div>
        <div className="card tile">
          <span>Sprints under way</span>
          <strong>{o.sprints_active}</strong>
          <span className="muted small">{o.sprints_completed} finished so far</span>
        </div>
        <div className="card tile">
          <span>Activities logged</span>
          <strong>{o.logged}</strong>
          <span className="muted small">{o.logged_today} today</span>
          <span className="muted small">{o.success} success · {o.partial_success} partial · {o.failure} failed</span>
        </div>
        <Link className="card tile" href="/admin/feedback?status=new">
          <span>New feedback</span>
          <strong>{o.feedback_new}</strong>
          <span className="muted small">{o.feedback_in_progress} in progress</span>
        </Link>
      </div>
      <p className="muted small">A user counts as active on the last day they opened the app.</p>
    </div>
  );
}
