import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { fmt, fmtLong, fmtRange, sprintDays } from "@/lib/dates";
import {
  canBeginRetro, getActivities, getGoals, getRetroNotes, getSprint, RETRO_LABEL, RetroCategory, stats, userToday,
} from "@/lib/data";
import { beginRetroAction, finishRetroAction } from "@/app/actions";
import { ActivityChip } from "@/components/ActivityBlock";
import { Goals } from "@/components/Goals";
import { ConfirmSubmit } from "@/components/ConfirmSubmit";
import { AddNoteForm, NoteItem } from "./RetroNotes";

const CATEGORIES: RetroCategory[] = ["went_well", "didnt_go_well", "do_differently"];

export default async function RetroPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ finished?: string }> }) {
  const [{ id }, { finished }] = await Promise.all([params, searchParams]);
  const user = await requireUser();
  const sprint = await getSprint(user.id, id);
  if (!sprint) notFound();
  const today = await userToday();
  const [goals, activities, notes] = await Promise.all([getGoals(sprint.sprint_id), getActivities(sprint.sprint_id), getRetroNotes(sprint.sprint_id)]);
  const st = stats(activities);
  const complete = !!sprint.completed_at;
  const editing = !complete && !!sprint.retro_started_at;
  const mayBegin = canBeginRetro(sprint, today);

  return (
    <div className="stack">
      <div>
        <h1>Retro: {sprint.sprint_name}</h1>
        <p className="muted">{fmtRange(sprint.start_date, sprint.end_date)}{complete && " · Complete"}</p>
      </div>

      {finished && complete && (
        <div className="card callout success">
          <p>Retro finished. This sprint is complete.</p>
          <Link className="btn primary" href="/plan">Plan your next sprint</Link>
        </div>
      )}

      <div className="retro-layout">
        <aside className="retro-days" aria-label="Sprint days">
          <h2 className="phone-only">Day by day</h2>
          {sprintDays(sprint.start_date).map((d) => {
            const list = activities.filter((a) => a.scheduled_date === d);
            return (
              <Link key={d} href={`/sprints/${sprint.sprint_id}/days/${d}`} className={`retro-day${d === today ? " today" : ""}`}>
                <span className="retro-date">{fmt(d)}</span>
                {list.length === 0 ? <span className="muted small">Rest</span> : list.map((a) => <ActivityChip key={a.activity_id} a={a} />)}
              </Link>
            );
          })}
        </aside>

        <div className="stack">
          <section className="card">
            <h2>Results</h2>
            {st.total === 0 ? (
              <p className="muted">No activities were planned in this sprint.</p>
            ) : (
              <div className="stats">
                <div className="stat r-success"><strong>{st.pct.success}%</strong><span>Success ({st.count.success})</span></div>
                <div className="stat r-partial_success"><strong>{st.pct.partial_success}%</strong><span>Partial success ({st.count.partial_success})</span></div>
                <div className="stat r-failure"><strong>{st.pct.failure}%</strong><span>Failed ({st.count.failure})</span></div>
                <div className="stat r-none"><strong>{st.count.none}</strong><span>Not logged ({st.pct.none}%)</span></div>
              </div>
            )}
            <p className="muted small">Out of {st.total} planned {st.total === 1 ? "activity" : "activities"}.</p>
          </section>

          <Goals goals={goals} compact />

          <section className="card stack" id="notes">
            <h2>Retro notes</h2>
            {!complete && !sprint.retro_started_at && (
              mayBegin ? (
                <form action={beginRetroAction}>
                  <input type="hidden" name="sprintId" value={sprint.sprint_id} />
                  <button className="btn primary">Begin retro</button>
                </form>
              ) : (
                <p className="muted">You can begin your retro from the last day of the sprint, {fmtLong(sprint.end_date)}.</p>
              )
            )}
            {(editing || complete) && CATEGORIES.map((c) => {
              const list = notes.filter((n) => n.category === c);
              return (
                <div key={c} className="retro-cat stack">
                  <h3>{RETRO_LABEL[c]}</h3>
                  {list.length === 0 && complete && <p className="muted small">No notes.</p>}
                  <ul className="note-list">
                    {list.map((n) => <NoteItem key={n.retro_note_id} note={n} editable={editing} />)}
                  </ul>
                  {editing && <AddNoteForm sprintId={sprint.sprint_id} category={c} />}
                </div>
              );
            })}
            {editing && (
              <form action={finishRetroAction} className="finish">
                <input type="hidden" name="sprintId" value={sprint.sprint_id} />
                <p className="muted small">Your notes are saved as you add them, so you can leave and come back. Finishing marks the sprint complete and locks it.</p>
                <ConfirmSubmit className="btn primary" message="Finish your retro? This marks the sprint complete and it can't be changed afterwards.">Finish retro</ConfirmSubmit>
              </form>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
