import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { fmtLong } from "@/lib/dates";
import { canEditPlan, getActivityForUser, getActivityTypes, userToday } from "@/lib/data";
import { EditForm } from "./EditForm";

export const metadata = { title: "Edit activity · SprintGains" };

export default async function EditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const found = await getActivityForUser(user.id, id);
  if (!found) notFound();
  const { activity: a, sprint } = found;
  const back = `/sprints/${sprint.sprint_id}/days/${a.scheduled_date}`;
  const today = await userToday();

  return (
    <div className="stack narrow">
      <p className="small"><Link className="tap" href={back}>← Back</Link></p>
      <h1>Edit activity</h1>
      <p className="muted">{fmtLong(a.scheduled_date)}</p>
      {canEditPlan(sprint, today) ? (
        <EditForm
          activityId={a.activity_id}
          types={await getActivityTypes()}
          initial={{ name: a.activity_name, typeId: String(a.activity_type_id), customType: a.custom_type_label ?? "", measure: a.measure, value: String(Number(a.target_value)), unit: a.target_unit }}
          back={back}
        />
      ) : (
        <p className="card callout">This sprint has started, so its plan is locked.</p>
      )}
    </div>
  );
}
