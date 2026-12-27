import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { countFeedback, FEEDBACK_LABEL, FEEDBACK_STATUSES, FeedbackStatus, fmtStamp, listFeedback, pageNumber } from "@/lib/admin";
import { userTimezone } from "@/lib/data";
import { setFeedbackStatusAction } from "../actions";
import { Pager } from "../Pager";

const ACTION_LABEL: Record<FeedbackStatus, string> = {
  new: "Move back to new",
  in_progress: "Mark in progress",
  complete: "Mark complete",
  cancelled: "Mark cancelled",
};

export default async function AdminFeedbackPage({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const status = FEEDBACK_STATUSES.find((s) => s === sp.status) ?? null;
  const page = pageNumber(sp.page);
  const [{ rows, more }, counts, tz] = await Promise.all([listFeedback(status, page), countFeedback(), userTimezone()]);
  const total = FEEDBACK_STATUSES.reduce((n, s) => n + counts[s], 0);

  return (
    <div className="stack">
      <h1>Feedback</h1>
      <nav className="filters" aria-label="Filter by status">
        <Link className="btn small" href="/admin/feedback" aria-current={status === null ? "page" : undefined}>All ({total})</Link>
        {FEEDBACK_STATUSES.map((s) => (
          <Link key={s} className="btn small" href={`/admin/feedback?status=${s}`} aria-current={status === s ? "page" : undefined}>
            {FEEDBACK_LABEL[s]} ({counts[s]})
          </Link>
        ))}
      </nav>
      {rows.length === 0 && <p className="card muted">{total === 0 ? "No feedback yet." : "Nothing here."}</p>}
      <ul className="admin-list">
        {rows.map((f) => (
          <li key={f.feedback_id} className="card feedback-item">
            <div className="history-head">
              <span>
                <Link href={`/admin/users/${f.user_id}`}>{f.firstname} {f.lastname}</Link> <span className="muted small">{f.email}</span>
              </span>
              <span className={`badge f-${f.status}`}>{FEEDBACK_LABEL[f.status]}</span>
            </div>
            <p className="notes">{f.message}</p>
            <p className="muted small">
              Submitted {fmtStamp(f.created_date, tz, true)}
              {f.status_changed_at && ` · Status changed ${fmtStamp(f.status_changed_at, tz, true)}`}
            </p>
            <form action={setFeedbackStatusAction} className="activity-actions">
              <input type="hidden" name="feedbackId" value={f.feedback_id} />
              {FEEDBACK_STATUSES.filter((s) => s !== f.status).map((s) => (
                <button key={s} className="btn small" name="status" value={s}>{ACTION_LABEL[s]}</button>
              ))}
            </form>
          </li>
        ))}
      </ul>
      <Pager path="/admin/feedback" params={status ? { status } : {}} page={page} more={more} />
    </div>
  );
}
