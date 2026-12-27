import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { fmtLong } from "@/lib/dates";
import { canLog, getActivityForUser, safeReturn, targetLabel, typeLabel, userToday } from "@/lib/data";
import { ResultBadge } from "@/components/ActivityBlock";
import { LogForm } from "./LogForm";

export const metadata = { title: "Log result · SprintGains" };

export default async function LogPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ from?: string }> }) {
  const [{ id }, { from }] = await Promise.all([params, searchParams]);
  const user = await requireUser();
  const found = await getActivityForUser(user.id, id);
  if (!found) notFound();
  const { activity: a, sprint } = found;
  const back = safeReturn(from, `/sprints/${sprint.sprint_id}/days/${a.scheduled_date}`);
  const today = await userToday();

  return (
    <div className="stack narrow">
      <p className="small"><Link className="tap" href={back}>← Back</Link></p>
      <h1>Log result</h1>
      <div className={`activity r-${a.result ?? "none"}`}>
        <div className="activity-head"><strong>{a.activity_name}</strong><ResultBadge result={a.result} /></div>
        <div className="activity-meta">{typeLabel(a)} · {targetLabel(a)} · {fmtLong(a.scheduled_date)}</div>
      </div>
      {canLog(sprint, a, today) ? (
        <LogForm activityId={a.activity_id} result={a.result} notes={a.notes ?? ""} returnTo={back} />
      ) : (
        <p className="card callout">
          {sprint.completed_at ? "This sprint is complete, so results can't be changed." : "This activity is on a future day. You can log it on the day or after."}
        </p>
      )}
    </div>
  );
}
