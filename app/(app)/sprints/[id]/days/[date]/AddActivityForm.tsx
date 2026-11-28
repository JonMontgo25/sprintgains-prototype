"use client";

import { useActionState, useState } from "react";
import { addActivityAction } from "@/app/actions";
import { ActivityFields } from "@/components/ActivityFields";
import { FormError } from "@/components/FormError";
import type { ActivityType } from "@/lib/data";

export function AddActivityForm({ sprintId, date, types }: { sprintId: string; date: string; types: ActivityType[] }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(addActivityAction, null);
  if (!open) return <div><button className="btn" onClick={() => setOpen(true)}>+ Add activity</button></div>;
  return (
    <form action={action} className="card stack">
      <h2>Add activity</h2>
      <input type="hidden" name="sprintId" value={sprintId} />
      <input type="hidden" name="date" value={date} />
      <FormError error={state?.error} />
      <ActivityFields types={types} />
      <div className="row end">
        <button type="button" className="btn" onClick={() => setOpen(false)}>Cancel</button>
        <button className="btn primary" disabled={pending}>{pending ? "Adding…" : "Add activity"}</button>
      </div>
    </form>
  );
}
