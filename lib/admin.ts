import "server-only";
import { one, query } from "./db";
import { isUuid } from "./data";

/** Queries across all users, for the admin dashboard. Callers must have passed requireAdmin(). */

export const PAGE_SIZE = 50;

export type FeedbackStatus = "new" | "in_progress" | "complete" | "cancelled";
export const FEEDBACK_STATUSES: FeedbackStatus[] = ["new", "in_progress", "complete", "cancelled"];
export const FEEDBACK_LABEL: Record<FeedbackStatus, string> = {
  new: "New",
  in_progress: "In progress",
  complete: "Complete",
  cancelled: "Cancelled",
};

export type Overview = {
  users: number;
  users_new: number;
  active_today: number;
  active_week: number;
  sprints_active: number;
  sprints_completed: number;
  logged: number;
  logged_today: number;
  success: number;
  partial_success: number;
  failure: number;
  feedback_new: number;
  feedback_in_progress: number;
};

/** Usage at a glance. "Today" is the admin's day; weeks are the last 7 days including today. */
export async function getOverview(tz: string): Promise<Overview> {
  const row = await one<Overview>(
    `WITH d AS (SELECT (now() AT TIME ZONE $1)::date AS today),
     u AS (SELECT (created_date AT TIME ZONE $1)::date AS joined, (last_seen_at AT TIME ZONE $1)::date AS seen FROM sprintgains.app_user),
     a AS (SELECT result, (result_logged_at AT TIME ZONE $1)::date AS logged_on FROM sprintgains.activity WHERE result IS NOT NULL)
     SELECT
       (SELECT count(*) FROM u)::int AS users,
       (SELECT count(*) FROM u, d WHERE joined > today - 7)::int AS users_new,
       (SELECT count(*) FROM u, d WHERE seen = today)::int AS active_today,
       (SELECT count(*) FROM u, d WHERE seen > today - 7)::int AS active_week,
       (SELECT count(*) FROM sprintgains.sprint, d WHERE completed_at IS NULL AND today BETWEEN start_date AND end_date)::int AS sprints_active,
       (SELECT count(*) FROM sprintgains.sprint WHERE completed_at IS NOT NULL)::int AS sprints_completed,
       (SELECT count(*) FROM a)::int AS logged,
       (SELECT count(*) FROM a, d WHERE logged_on = today)::int AS logged_today,
       (SELECT count(*) FROM a WHERE result = 'success')::int AS success,
       (SELECT count(*) FROM a WHERE result = 'partial_success')::int AS partial_success,
       (SELECT count(*) FROM a WHERE result = 'failure')::int AS failure,
       (SELECT count(*) FROM sprintgains.feedback WHERE status = 'new')::int AS feedback_new,
       (SELECT count(*) FROM sprintgains.feedback WHERE status = 'in_progress')::int AS feedback_in_progress`,
    [tz],
  );
  return row!;
}

export type AdminUser = {
  user_id: string;
  email: string;
  firstname: string;
  lastname: string;
  created_date: Date | string;
  last_seen_at: Date | string;
  sprints: number;
  planned: number;
  logged: number;
};

const USER_COLS = `u.user_id, u.email, u.firstname, u.lastname, u.created_date, u.last_seen_at,
  (SELECT count(*) FROM sprintgains.sprint s WHERE s.user_id = u.user_id)::int AS sprints,
  (SELECT count(*) FROM sprintgains.activity a JOIN sprintgains.sprint s USING (sprint_id) WHERE s.user_id = u.user_id)::int AS planned,
  (SELECT count(a.result) FROM sprintgains.activity a JOIN sprintgains.sprint s USING (sprint_id) WHERE s.user_id = u.user_id)::int AS logged`;

/** Most recently active first. Asks for one extra row so the page knows whether there are more. */
export async function listUsers(search: string, page: number) {
  const rows = await query<AdminUser>(
    `SELECT ${USER_COLS} FROM sprintgains.app_user u
     WHERE $1 = '' OR position(lower($1) in lower(u.firstname || ' ' || u.lastname || ' ' || u.email)) > 0
     ORDER BY u.last_seen_at DESC, u.user_id LIMIT $2 OFFSET $3`,
    [search, PAGE_SIZE + 1, (page - 1) * PAGE_SIZE],
  );
  return { rows: rows.slice(0, PAGE_SIZE), more: rows.length > PAGE_SIZE };
}

export function getUser(userId: string) {
  if (!isUuid(userId)) return Promise.resolve(null);
  return one<AdminUser>(`SELECT ${USER_COLS} FROM sprintgains.app_user u WHERE u.user_id = $1`, [userId]);
}

export type FeedbackItem = {
  feedback_id: string;
  user_id: string;
  firstname: string;
  lastname: string;
  email: string;
  message: string;
  status: FeedbackStatus;
  status_changed_at: Date | string | null;
  created_date: Date | string;
};

export async function listFeedback(status: FeedbackStatus | null, page: number) {
  const rows = await query<FeedbackItem>(
    `SELECT f.feedback_id, f.user_id, u.firstname, u.lastname, u.email, f.message, f.status, f.status_changed_at, f.created_date
     FROM sprintgains.feedback f JOIN sprintgains.app_user u USING (user_id)
     WHERE $1::text IS NULL OR f.status::text = $1
     ORDER BY f.created_date DESC, f.feedback_id LIMIT $2 OFFSET $3`,
    [status, PAGE_SIZE + 1, (page - 1) * PAGE_SIZE],
  );
  return { rows: rows.slice(0, PAGE_SIZE), more: rows.length > PAGE_SIZE };
}

export async function countFeedback(): Promise<Record<FeedbackStatus, number>> {
  const counts = { new: 0, in_progress: 0, complete: 0, cancelled: 0 };
  for (const r of await query<{ status: FeedbackStatus; n: number }>("SELECT status, count(*)::int AS n FROM sprintgains.feedback GROUP BY status")) {
    counts[r.status] = r.n;
  }
  return counts;
}

export async function setFeedbackStatus(feedbackId: string, status: FeedbackStatus) {
  await query(
    "UPDATE sprintgains.feedback SET status = $2, status_changed_at = now() WHERE feedback_id = $1 AND status <> $2",
    [feedbackId, status],
  );
}

/** A timestamp as a date (and time) in the admin's timezone. */
export function fmtStamp(t: Date | string, tz: string, withTime = false) {
  return new Date(t).toLocaleString("en-US", {
    timeZone: tz, month: "short", day: "numeric", year: "numeric", ...(withTime && { hour: "numeric", minute: "2-digit" }),
  });
}

/** ?page= as a whole number from 1. */
export function pageNumber(value: string | undefined) {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= 100_000 ? n : 1;
}
