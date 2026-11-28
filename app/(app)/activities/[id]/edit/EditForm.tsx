"use client";

import Link from "next/link";
import { useActionState } from "react";
import { updateActivityAction } from "@/app/actions";
import { ActivityFields, ActivityValues } from "@/components/ActivityFields";
import { FormError } from "@/components/FormError";
import type { ActivityType } from "@/lib/data";

export function EditForm({ activityId, types, initial, back }: { activityId: string; types: ActivityType[]; initial: ActivityValues; back: string }) {
  const [state, action, pending] = useActionState(updateActivityAction, null);
  return (
    <form action={action} className="card stack">
      <input type="hidden" name="activityId" value={activityId} />
      <FormError error={state?.error} />
      <ActivityFields types={types} initial={initial} />
      <div className="row end">
        <Link className="btn" href={back}>Cancel</Link>
        <button className="btn primary" disabled={pending}>{pending ? "Saving…" : "Save changes"}</button>
      </div>
    </form>
  );
}
