import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getActivityTypes, getLastCompletedSprint, getOpenSprint, getRetroNotes, userToday } from "@/lib/data";
import { allowedStartMondays } from "@/lib/planning";
import { PlanForm } from "./PlanForm";

export const metadata = { title: "Plan a sprint · SprintGains" };

export default async function PlanPage() {
  const user = await requireUser();
  const today = await userToday();
  const open = await getOpenSprint(user.id);

  if (open) {
    return (
      <div className="stack">
        <h1>Plan a sprint</h1>
        <div className="card callout">
          <p>You already have a current sprint, <strong>{open.sprint_name}</strong>. You can plan your next sprint once its retro is finished.</p>
          <Link className="btn" href="/sprint">View current sprint</Link>
        </div>
      </div>
    );
  }

  const last = await getLastCompletedSprint(user.id);
  const [types, notes] = await Promise.all([getActivityTypes(), last ? getRetroNotes(last.sprint_id) : Promise.resolve([])]);
  const lessons = notes.filter((n) => n.category === "do_differently").map((n) => n.note_text);
  const mondays = allowedStartMondays(today, last?.end_date ?? null);

  return (
    <div className="stack">
      <h1>{last ? "Plan your next sprint" : "Plan your first sprint"}</h1>
      {last && (
        <section className="card lessons">
          <h2>From your last retro: what you&apos;ll do differently</h2>
          {lessons.length ? (
            <ul>{lessons.map((l, i) => <li key={i}>{l}</li>)}</ul>
          ) : (
            <p className="muted">You didn&apos;t add any notes here last time.</p>
          )}
        </section>
      )}
      <PlanForm types={types} mondays={mondays} />
    </div>
  );
}
