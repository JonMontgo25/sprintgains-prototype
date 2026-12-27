"use client";

import { useActionState } from "react";
import { FormError } from "@/components/FormError";
import { NotesField } from "@/components/NotesField";
import { submitFeedbackAction } from "./actions";
import { FEEDBACK_MAX } from "./limits";

export function FeedbackForm() {
  const [state, action, pending] = useActionState(submitFeedbackAction, null);
  return (
    <form action={action} className="card stack">
      <FormError error={state?.error} />
      <NotesField name="message" label="Your feedback" max={FEEDBACK_MAX} rows={7} required />
      <div><button className="btn primary" disabled={pending}>{pending ? "Sending…" : "Send feedback"}</button></div>
    </form>
  );
}
