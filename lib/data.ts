import "server-only";
import { cookies } from "next/headers";
import { one, query } from "./db";
import { DEFAULT_TZ, ISODate, todayIn, daysBetween } from "./dates";

export type Result = "success" | "partial_success" | "failure";
export type RetroCategory = "went_well" | "didnt_go_well" | "do_differently";

export const RESULT_LABEL: Record<Result | "none", string> = {
  success: "Success",
  partial_success: "Partial success",
  failure: "Failed",
  none: "Not logged",
};

export const RETRO_LABEL: Record<RetroCategory, string> = {
  went_well: "What went well",
  didnt_go_well: "What didn't go well",
  do_differently: "What I'll do differently next sprint",
};

export type Sprint = {
  sprint_id: string;
  user_id: string;
  sprint_name: string;
  start_date: ISODate;
  end_date: ISODate;
  retro_started_at: Date | null;
  completed_at: Date | null;
};

export type Goal = { sprint_goal_id: string; goal_text: string; goal_order: number };

export type Activity = {
  activity_id: string;
  sprint_id: string;
  scheduled_date: ISODate;
  slot: number;
  activity_name: string;
  activity_type_id: number;
  type_name: string;
  custom_type_label: string | null;
  measure: "distance" | "time";
  target_value: string;
  target_unit: "mi" | "km" | "min";
  result: Result | null;
  notes: string | null;
};

export type RetroNote = { retro_note_id: string; category: RetroCategory; note_text: string };

export type ActivityType = { activity_type_id: number; activity_type_name: string };

export type SprintState = "upcoming" | "active" | "ended" | "completed";

export async function userToday(): Promise<ISODate> {
  return todayIn(await userTimezone());
}

/** The browser's timezone, or the default if the cookie is missing or invalid. */
export async function userTimezone(): Promise<string> {
  try {
    const tz = decodeURIComponent((await cookies()).get("tz")?.value ?? DEFAULT_TZ);
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return tz;
  } catch {
    return DEFAULT_TZ;
  }
}

export function sprintState(s: Sprint, today: ISODate): SprintState {
  if (s.completed_at) return "completed";
  if (today < s.start_date) return "upcoming";
  if (today <= s.end_date) return "active";
  return "ended";
}

/** "Day 5 of 14" style info; null when today is outside the sprint. */
export function sprintDay(s: Sprint, today: ISODate) {
  const n = daysBetween(s.start_date, today) + 1;
  if (n < 1 || n > 14) return null;
  return { day: n, left: 14 - n };
}

/** Plans can be changed only before the sprint's start date. */
export function canEditPlan(s: Sprint, today: ISODate) {
  return !s.completed_at && today < s.start_date;
}

/** Results can be logged on today or earlier, until the retro is finished. */
export function canLog(s: Sprint, a: { scheduled_date: ISODate }, today: ISODate) {
  return !s.completed_at && a.scheduled_date <= today;
}

/** Retro can begin from the last day of the sprint. */
export function canBeginRetro(s: Sprint, today: ISODate) {
  return !s.completed_at && today >= s.end_date;
}

const SPRINT_COLS = `sprint_id, user_id, sprint_name, start_date::text AS start_date, end_date::text AS end_date, retro_started_at, completed_at`;

export function getOpenSprint(userId: string) {
  return one<Sprint>(`SELECT ${SPRINT_COLS} FROM sprintgains.sprint WHERE user_id = $1 AND completed_at IS NULL`, [userId]);
}

export function getLastCompletedSprint(userId: string) {
  return one<Sprint>(
    `SELECT ${SPRINT_COLS} FROM sprintgains.sprint WHERE user_id = $1 AND completed_at IS NOT NULL ORDER BY start_date DESC LIMIT 1`,
    [userId],
  );
}

export function getSprint(userId: string, sprintId: string) {
  if (!isUuid(sprintId)) return Promise.resolve(null);
  return one<Sprint>(`SELECT ${SPRINT_COLS} FROM sprintgains.sprint WHERE user_id = $1 AND sprint_id = $2`, [userId, sprintId]);
}

export function getCompletedSprints(userId: string) {
  return query<Sprint>(
    `SELECT ${SPRINT_COLS} FROM sprintgains.sprint WHERE user_id = $1 AND completed_at IS NOT NULL ORDER BY start_date DESC`,
    [userId],
  );
}

export async function hasAnySprint(userId: string) {
  return !!(await one("SELECT 1 FROM sprintgains.sprint WHERE user_id = $1 LIMIT 1", [userId]));
}

export function getGoals(sprintId: string) {
  return query<Goal>("SELECT sprint_goal_id, goal_text, goal_order FROM sprintgains.sprint_goal WHERE sprint_id = $1 ORDER BY goal_order", [sprintId]);
}

const ACTIVITY_COLS = `a.activity_id, a.sprint_id, a.scheduled_date::text AS scheduled_date, a.slot, a.activity_name,
  a.activity_type_id, t.activity_type_name AS type_name, a.custom_type_label, a.measure, a.target_value::text AS target_value,
  a.target_unit, a.result, a.notes`;

export function getActivities(sprintId: string) {
  return query<Activity>(
    `SELECT ${ACTIVITY_COLS} FROM sprintgains.activity a JOIN sprintgains.activity_type t USING (activity_type_id)
     WHERE a.sprint_id = $1 ORDER BY a.scheduled_date, a.created_date`,
    [sprintId],
  );
}

export function getDayActivities(sprintId: string, date: ISODate) {
  return query<Activity>(
    `SELECT ${ACTIVITY_COLS} FROM sprintgains.activity a JOIN sprintgains.activity_type t USING (activity_type_id)
     WHERE a.sprint_id = $1 AND a.scheduled_date = $2 ORDER BY a.created_date`,
    [sprintId, date],
  );
}

/** An activity together with its sprint, only if it belongs to the user. */
export async function getActivityForUser(userId: string, activityId: string) {
  if (!isUuid(activityId)) return null;
  const a = await one<Activity>(
    `SELECT ${ACTIVITY_COLS} FROM sprintgains.activity a JOIN sprintgains.activity_type t USING (activity_type_id)
     JOIN sprintgains.sprint s ON s.sprint_id = a.sprint_id WHERE a.activity_id = $1 AND s.user_id = $2`,
    [activityId, userId],
  );
  if (!a) return null;
  const s = await getSprint(userId, a.sprint_id);
  return s ? { activity: a, sprint: s } : null;
}

export function getActivityTypes() {
  return query<ActivityType>("SELECT activity_type_id, activity_type_name FROM sprintgains.activity_type ORDER BY sort_order");
}

export function getRetroNotes(sprintId: string) {
  return query<RetroNote>(
    "SELECT retro_note_id, category, note_text FROM sprintgains.retro_note WHERE sprint_id = $1 ORDER BY created_date",
    [sprintId],
  );
}

export function typeLabel(a: Pick<Activity, "type_name" | "custom_type_label">) {
  return a.type_name === "Other" && a.custom_type_label ? a.custom_type_label : a.type_name;
}

export function targetLabel(a: Pick<Activity, "target_value" | "target_unit">) {
  const v = Number(a.target_value);
  const n = Number.isInteger(v) ? String(v) : String(+v.toFixed(2));
  return `${n} ${a.target_unit === "min" ? "min" : a.target_unit}`;
}

export function stats(activities: Pick<Activity, "result">[]) {
  const total = activities.length;
  const count = { success: 0, partial_success: 0, failure: 0, none: 0 };
  for (const a of activities) count[a.result ?? "none"]++;
  const pct = (n: number) => (total ? Math.round((n / total) * 100) : 0);
  return {
    total,
    count,
    pct: { success: pct(count.success), partial_success: pct(count.partial_success), failure: pct(count.failure), none: pct(count.none) },
  };
}

export function isUuid(s: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
}

/** Only allow same-site relative paths as return targets. */
export function safeReturn(path: unknown, fallback = "/") {
  return typeof path === "string" && path.startsWith("/") && !path.startsWith("//") && !path.includes("\\") ? path : fallback;
}
