"use client";

import { useActionState } from "react";
import { FormError } from "@/components/FormError";
import { changeEmailAction, changePasswordAction } from "../../actions";

export function EmailForm({ userId, email }: { userId: string; email: string }) {
  const [state, action, pending] = useActionState(changeEmailAction, null);
  return (
    <form action={action} className="card">
      <h2>Change email</h2>
      <input type="hidden" name="userId" value={userId} />
      <label>
        Email
        <input name="email" type="email" required autoComplete="off" defaultValue={state?.email ?? email} />
      </label>
      <FormError error={state?.error} />
      {state?.ok && <p className="ok" role="status">{state.ok}</p>}
      <button className="btn primary" disabled={pending}>{pending ? "Saving…" : "Save email"}</button>
    </form>
  );
}

export function PasswordForm({ userId }: { userId: string }) {
  const [state, action, pending] = useActionState(changePasswordAction, null);
  return (
    <form action={action} className="card">
      <h2>Set a new password</h2>
      <input type="hidden" name="userId" value={userId} />
      <label>
        New password
        <input name="password" type="password" required minLength={8} maxLength={128} autoComplete="new-password" />
        <span className="hint">At least 8 characters. SprintGains doesn&apos;t email it, so you need to pass it on.</span>
      </label>
      <FormError error={state?.error} />
      {state?.ok && <p className="ok" role="status">{state.ok}</p>}
      <button className="btn primary" disabled={pending}>{pending ? "Saving…" : "Set password"}</button>
    </form>
  );
}
