"use server";

import { redirect } from "next/navigation";
import { signIn, signOut, signUp } from "@/lib/auth";

export type AuthState = { error?: string; values?: Record<string, string> } | null;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function signUpAction(_prev: AuthState, fd: FormData): Promise<AuthState> {
  const firstname = String(fd.get("firstname") ?? "").trim();
  const lastname = String(fd.get("lastname") ?? "").trim();
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const values = { firstname, lastname, email };

  if (!firstname || !lastname) return { error: "Enter your first and last name.", values };
  if (firstname.length > 50 || lastname.length > 50) return { error: "Names can be at most 50 characters.", values };
  if (!EMAIL.test(email)) return { error: "Enter a valid email address.", values };
  if (password.length < 8) return { error: "Password must be at least 8 characters.", values };

  const r = await signUp(firstname, lastname, email, password);
  if (r.error) return { error: r.error, values };
  redirect("/plan");
}

export async function signInAction(_prev: AuthState, fd: FormData): Promise<AuthState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password.", values: { email } };
  const r = await signIn(email, password);
  if (r.error) return { error: r.error, values: { email } };
  redirect("/");
}

export async function signOutAction() {
  await signOut();
  redirect("/sign-in");
}
