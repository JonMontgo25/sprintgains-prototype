import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getLastCompletedSprint, getOpenSprint } from "@/lib/data";

export default async function CurrentSprint() {
  const user = await requireUser();
  const s = (await getOpenSprint(user.id)) ?? (await getLastCompletedSprint(user.id));
  if (s) redirect(`/sprints/${s.sprint_id}`);
  return (
    <div className="card callout">
      <p>You don&apos;t have a sprint yet.</p>
      <Link className="btn primary" href="/plan">Plan your first sprint</Link>
    </div>
  );
}
