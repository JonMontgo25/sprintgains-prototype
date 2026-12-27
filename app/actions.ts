"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { one, query, transaction, pgCode, Statement } from "@/lib/db";
import {
  canBeginRetro, canEditPlan, canLog, getActivities, getActivityForUser, getActivityTypes, getLastCompletedSprint,
  getOpenSprint, getSprint, safeReturn, userToday, RetroCategory, Result,
} from "@/lib/data";
import { addDays, isISODate, isMonday } from "@/lib/dates";
import { fromForm, parseActivity, RawActivity } from "@/lib/activityInput";
import { allowedStartMondays } from "@/lib/planning";
import { MAX_PER_DAY } from "@/lib/copy";

export type FormState = { error?: string } | null;

/* ---------------------------------------------------------------- Plan */

type PlanPayload = { name?: unknown; startDate?: unknown; goals?: unknown; activities?: unknown };

export async function createSprintAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const today = await userToday();

  let payload: PlanPayload;
  try {
    payload = JSON.parse(String(fd.get("payload") ?? "{}"));
  } catch {
    return { error: "Something went wrong reading your plan. Please try again." };
  }

  if (await getOpenSprint(user.id)) return { error: "You already have a current sprint. Finish its retro before planning a new one." };

  const name = String(payload.name ?? "").trim();
  if (!name) return { error: "Give your sprint a name." };
  if (name.length > 100) return { error: "Sprint names can be at most 100 characters." };

  const start = payload.startDate;
  const allowed = allowedStartMondays(today, (await getLastCompletedSprint(user.id))?.end_date ?? null);
  if (!isISODate(start) || !isMonday(start) || !allowed.includes(start)) return { error: "Choose a start date from the list." };
  const end = addDays(start, 13);

  const goals = Array.isArray(payload.goals) ? payload.goals.map((g) => String(g ?? "").trim()).filter(Boolean) : [];
  if (goals.length === 0) return { error: "Add at least one sprint goal." };
  if (goals.length > 10) return { error: "A sprint can have at most 10 goals." };
  if (goals.some((g) => g.length > 200)) return { error: "Goals can be at most 200 characters." };

  const types = await getActivityTypes();
  const rawActs = Array.isArray(payload.activities) ? (payload.activities as (RawActivity & { date?: unknown })[]) : [];
  const perDay = new Map<string, number>();
  const sprintId = crypto.randomUUID();
  const statements: Statement[] = [
    { text: "INSERT INTO sprintgains.sprint (sprint_id, user_id, sprint_name, start_date) VALUES ($1,$2,$3,$4)", params: [sprintId, user.id, name, start] },
    ...goals.map((g, i) => ({
      text: "INSERT INTO sprintgains.sprint_goal (sprint_id, goal_text, goal_order) VALUES ($1,$2,$3)",
      params: [sprintId, g, i + 1],
    })),
  ];
  for (const raw of rawActs) {
    const date = raw.date;
    if (!isISODate(date) || date < start || date > end) return { error: "An activity is on a day outside the sprint." };
    const slot = (perDay.get(date) ?? 0) + 1;
    if (slot > 2) return { error: "A day can have at most two activities." };
    perDay.set(date, slot);
    const a = parseActivity(raw, types);
    if (typeof a === "string") return { error: a };
    statements.push({
      text: `INSERT INTO sprintgains.activity (sprint_id, scheduled_date, slot, activity_name, activity_type_id, custom_type_label, measure, target_value, target_unit)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      params: [sprintId, date, slot, a.name, a.typeId, a.customType, a.measure, a.value, a.unit],
    });
  }

  try {
    await transaction(statements);
  } catch (e) {
    if (pgCode(e) === "23505") return { error: "You already have a current sprint." };
    throw e;
  }
  revalidatePath("/", "layout");
  redirect("/");
}

/* ---------------------------------------------------- Edit plan (before start) */

async function editableSprint(userId: string, sprintId: string) {
  const s = await getSprint(userId, sprintId);
  if (!s) return { error: "Sprint not found." } as const;
  if (!canEditPlan(s, await userToday())) return { error: "This sprint has started, so its plan is locked." } as const;
  return { sprint: s } as const;
}

export async function addActivityAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const sprintId = String(fd.get("sprintId") ?? "");
  const date = fd.get("date");
  const r = await editableSprint(user.id, sprintId);
  if ("error" in r) return { error: r.error };
  if (!isISODate(date) || date < r.sprint.start_date || date > r.sprint.end_date) return { error: "That day isn't in this sprint." };

  const a = parseActivity(fromForm(fd), await getActivityTypes());
  if (typeof a === "string") return { error: a };

  const used = (await query<{ slot: number }>("SELECT slot FROM sprintgains.activity WHERE sprint_id = $1 AND scheduled_date = $2", [sprintId, date])).map((x) => x.slot);
  const slot = [1, 2].find((n) => !used.includes(n));
  if (!slot) return { error: "This day already has two activities." };
  try {
    await query(
      `INSERT INTO sprintgains.activity (sprint_id, scheduled_date, slot, activity_name, activity_type_id, custom_type_label, measure, target_value, target_unit)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [sprintId, date, slot, a.name, a.typeId, a.customType, a.measure, a.value, a.unit],
    );
  } catch (e) {
    if (pgCode(e) === "23505") return { error: "This day already has two activities." };
    throw e;
  }
  revalidatePath("/", "layout");
  redirect(`/sprints/${sprintId}/days/${date}`);
}

/** Copies activities to other days of the same sprint. All the copies are saved, or none are. */
export async function copyActivitiesAction(sprintId: string, copies: { id: string; date: string }[]): Promise<FormState> {
  const user = await requireUser();
  const r = await editableSprint(user.id, String(sprintId));
  if ("error" in r) return { error: r.error };
  if (!Array.isArray(copies) || copies.length === 0) return { error: "Choose at least one day." };

  const existing = await getActivities(r.sprint.sprint_id);
  const slots = new Map<string, number[]>();
  for (const a of existing) slots.set(a.scheduled_date, [...(slots.get(a.scheduled_date) ?? []), a.slot]);

  const statements: Statement[] = [];
  for (const c of copies) {
    const date = c?.date;
    if (!isISODate(date) || date < r.sprint.start_date || date > r.sprint.end_date) return { error: "That day isn't in this sprint." };
    if (!existing.some((a) => a.activity_id === c.id)) return { error: "An activity you're copying is no longer in this sprint. Refresh the page and try again." };
    const used = slots.get(date) ?? [];
    const slot = Array.from({ length: MAX_PER_DAY }, (_, i) => i + 1).find((n) => !used.includes(n));
    if (!slot) return { error: "One of those days already has two activities. Refresh the page and try again." };
    slots.set(date, [...used, slot]);
    statements.push({
      text: `INSERT INTO sprintgains.activity (sprint_id, scheduled_date, slot, activity_name, activity_type_id, custom_type_label, measure, target_value, target_unit)
             SELECT sprint_id, $3::date, $4::smallint, activity_name, activity_type_id, custom_type_label, measure, target_value, target_unit
             FROM sprintgains.activity WHERE activity_id = $1 AND sprint_id = $2`,
      params: [c.id, r.sprint.sprint_id, date, slot],
    });
  }
  try {
    await transaction(statements);
  } catch (e) {
    if (pgCode(e) === "23505") return { error: "One of those days was just changed. Refresh the page and try again." };
    throw e;
  }
  revalidatePath("/", "layout");
  return null;
}

export async function updateActivityAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const found = await getActivityForUser(user.id, String(fd.get("activityId") ?? ""));
  if (!found) return { error: "Activity not found." };
  const r = await editableSprint(user.id, found.sprint.sprint_id);
  if ("error" in r) return { error: r.error };

  const a = parseActivity(fromForm(fd), await getActivityTypes());
  if (typeof a === "string") return { error: a };
  await query(
    `UPDATE sprintgains.activity SET activity_name=$2, activity_type_id=$3, custom_type_label=$4, measure=$5, target_value=$6, target_unit=$7, last_updated=now()
     WHERE activity_id = $1`,
    [found.activity.activity_id, a.name, a.typeId, a.customType, a.measure, a.value, a.unit],
  );
  revalidatePath("/", "layout");
  redirect(`/sprints/${found.sprint.sprint_id}/days/${found.activity.scheduled_date}`);
}

export async function deleteActivityAction(fd: FormData) {
  const user = await requireUser();
  const found = await getActivityForUser(user.id, String(fd.get("activityId") ?? ""));
  if (!found) redirect("/");
  const r = await editableSprint(user.id, found.sprint.sprint_id);
  if (!("error" in r)) {
    await query("DELETE FROM sprintgains.activity WHERE activity_id = $1", [found.activity.activity_id]);
    revalidatePath("/", "layout");
  }
  redirect(`/sprints/${found.sprint.sprint_id}/days/${found.activity.scheduled_date}`);
}

/* ---------------------------------------------------------------- Log */

const RESULTS: Result[] = ["success", "partial_success", "failure"];

export async function logResultAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const found = await getActivityForUser(user.id, String(fd.get("activityId") ?? ""));
  if (!found) return { error: "Activity not found." };
  const today = await userToday();
  if (!canLog(found.sprint, found.activity, today))
    return { error: found.sprint.completed_at ? "This sprint is complete, so results can't be changed." : "You can't log results for a future day." };

  const back = safeReturn(fd.get("returnTo"), `/sprints/${found.sprint.sprint_id}/days/${found.activity.scheduled_date}`);

  if (fd.get("intent") === "clear") {
    await query("UPDATE sprintgains.activity SET result = NULL, notes = NULL, result_logged_at = NULL, last_updated = now() WHERE activity_id = $1", [found.activity.activity_id]);
  } else {
    const result = fd.get("result") as Result;
    if (!RESULTS.includes(result)) return { error: "Choose Success, Partial success or Failed." };
    const notes = String(fd.get("notes") ?? "").replace(/\r\n/g, "\n").trim();
    if ([...notes].length > 500) return { error: "Notes can be at most 500 characters." };
    await query(
      "UPDATE sprintgains.activity SET result = $2, notes = $3, result_logged_at = now(), last_updated = now() WHERE activity_id = $1",
      [found.activity.activity_id, result, notes || null],
    );
  }
  revalidatePath("/", "layout");
  redirect(back);
}

/* ---------------------------------------------------------------- Retro */

const CATEGORIES: RetroCategory[] = ["went_well", "didnt_go_well", "do_differently"];

async function retroSprint(userId: string, sprintId: string) {
  const s = await getSprint(userId, sprintId);
  if (!s || s.completed_at) return null;
  if (!canBeginRetro(s, await userToday())) return null;
  return s;
}

export async function beginRetroAction(fd: FormData) {
  const user = await requireUser();
  const s = await retroSprint(user.id, String(fd.get("sprintId") ?? ""));
  if (s && !s.retro_started_at) {
    await query("UPDATE sprintgains.sprint SET retro_started_at = now() WHERE sprint_id = $1", [s.sprint_id]);
    revalidatePath("/", "layout");
  }
  redirect(s ? `/sprints/${s.sprint_id}/retro#notes` : "/retro");
}

function noteText(fd: FormData): string | { error: string } {
  const text = String(fd.get("text") ?? "").replace(/\r\n/g, "\n").trim();
  if (!text) return { error: "Write something before saving the note." };
  if ([...text].length > 500) return { error: "Notes can be at most 500 characters." };
  return text;
}

export async function addRetroNoteAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const s = await retroSprint(user.id, String(fd.get("sprintId") ?? ""));
  if (!s || !s.retro_started_at) return { error: "This retro isn't open." };
  const category = fd.get("category") as RetroCategory;
  if (!CATEGORIES.includes(category)) return { error: "Unknown note type." };
  const text = noteText(fd);
  if (typeof text !== "string") return text;
  await query("INSERT INTO sprintgains.retro_note (sprint_id, category, note_text) VALUES ($1,$2,$3)", [s.sprint_id, category, text]);
  revalidatePath(`/sprints/${s.sprint_id}/retro`);
  return null;
}

async function ownedOpenNote(userId: string, noteId: string) {
  return one<{ sprint_id: string }>(
    `SELECT n.sprint_id FROM sprintgains.retro_note n JOIN sprintgains.sprint s USING (sprint_id)
     WHERE n.retro_note_id = $1 AND s.user_id = $2 AND s.completed_at IS NULL`,
    [noteId, userId],
  ).catch(() => null);
}

export async function updateRetroNoteAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const noteId = String(fd.get("noteId") ?? "");
  const n = await ownedOpenNote(user.id, noteId);
  if (!n) return { error: "This note can't be changed." };
  const text = noteText(fd);
  if (typeof text !== "string") return text;
  await query("UPDATE sprintgains.retro_note SET note_text = $2, last_updated = now() WHERE retro_note_id = $1", [noteId, text]);
  revalidatePath(`/sprints/${n.sprint_id}/retro`);
  redirect(`/sprints/${n.sprint_id}/retro#notes`);
}

export async function deleteRetroNoteAction(fd: FormData) {
  const user = await requireUser();
  const noteId = String(fd.get("noteId") ?? "");
  const n = await ownedOpenNote(user.id, noteId);
  if (n) {
    await query("DELETE FROM sprintgains.retro_note WHERE retro_note_id = $1", [noteId]);
    revalidatePath(`/sprints/${n.sprint_id}/retro`);
  }
  redirect(n ? `/sprints/${n.sprint_id}/retro#notes` : "/");
}

export async function finishRetroAction(fd: FormData) {
  const user = await requireUser();
  const s = await retroSprint(user.id, String(fd.get("sprintId") ?? ""));
  if (s && s.retro_started_at) {
    await query("UPDATE sprintgains.sprint SET completed_at = now() WHERE sprint_id = $1 AND completed_at IS NULL", [s.sprint_id]);
    revalidatePath("/", "layout");
    redirect(`/sprints/${s.sprint_id}/retro?finished=1`);
  }
  redirect("/retro");
}
