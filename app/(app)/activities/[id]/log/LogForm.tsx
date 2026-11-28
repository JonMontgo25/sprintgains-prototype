"use client";

import { useActionState } from "react";
import { logResultAction } from "@/app/actions";
import { FormError } from "@/components/FormError";
import { NotesField } from "@/components/NotesField";
import type { Result } from "@/lib/data";

const OPTIONS: { value: Result; label: string }[] = [
  { value: "success", label: "Success" },
  { value: "partial_success", label: "Partial success" },
  { value: "failure", label: "Failed" },
];

export function LogForm({ activityId, result, notes, returnTo }: { activityId: string; result: Result | null; notes: string; returnTo: string }) {
  const [state, action, pending] = useActionState(logResultAction, null);
  return (
    <form action={action} className="card stack">
      <input type="hidden" name="activityId" value={activityId} />
      <input type="hidden" name="returnTo" value={returnTo} />
      <FormError error={state?.error} />
      <fieldset className="result-choices">
        <legend>How did it go?</legend>
        {OPTIONS.map((o) => (
          <label key={o.value} className={`result-choice r-${o.value}`}>
            <input type="radio" name="result" value={o.value} defaultChecked={result === o.value} required />
            {o.label}
          </label>
        ))}
      </fieldset>
      <NotesField initial={notes} />
      <div className="row">
        <button className="btn primary" name="intent" value="save" disabled={pending}>{pending ? "Saving…" : "Save result"}</button>
        {result && (
          <button className="btn" name="intent" value="clear" formNoValidate disabled={pending}>
            Clear result
          </button>
        )}
      </div>
    </form>
  );
}
