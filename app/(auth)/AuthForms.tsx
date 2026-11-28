"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signInAction, signUpAction } from "./actions";

export function SignInForm() {
  const [state, action, pending] = useActionState(signInAction, null);
  return (
    <form action={action} className="card auth-card">
      <h1>Sign in</h1>
      {state?.error && <p className="error" role="alert">{state.error}</p>}
      <label>
        Email
        <input name="email" type="email" autoComplete="email" required defaultValue={state?.values?.email} />
      </label>
      <label>
        Password
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      <button className="btn primary" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
      <p className="muted">New to SprintGains? <Link href="/sign-up">Create an account</Link></p>
    </form>
  );
}

export function SignUpForm() {
  const [state, action, pending] = useActionState(signUpAction, null);
  const v = state?.values ?? {};
  return (
    <form action={action} className="card auth-card">
      <h1>Create your account</h1>
      {state?.error && <p className="error" role="alert">{state.error}</p>}
      <div className="row">
        <label>
          First name
          <input name="firstname" autoComplete="given-name" required maxLength={50} defaultValue={v.firstname} />
        </label>
        <label>
          Last name
          <input name="lastname" autoComplete="family-name" required maxLength={50} defaultValue={v.lastname} />
        </label>
      </div>
      <label>
        Email
        <input name="email" type="email" autoComplete="email" required defaultValue={v.email} />
      </label>
      <label>
        Password
        <input name="password" type="password" autoComplete="new-password" required minLength={8} />
        <span className="hint">At least 8 characters.</span>
      </label>
      <button className="btn primary" disabled={pending}>{pending ? "Creating account…" : "Create account"}</button>
      <p className="muted">Already have an account? <Link href="/sign-in">Sign in</Link></p>
    </form>
  );
}
