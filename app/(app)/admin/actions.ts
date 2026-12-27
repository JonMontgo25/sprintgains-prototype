"use server";

import { revalidatePath } from "next/cache";
import { adminSetEmail, adminSetPassword, requireAdmin } from "@/lib/auth";
import { FEEDBACK_STATUSES, FeedbackStatus, getUser, setFeedbackStatus } from "@/lib/admin";
import { isUuid } from "@/lib/data";

export type AccountState = { error?: string; ok?: string; email?: string } | null;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function changeEmailAction(_prev: AccountState, fd: FormData): Promise<AccountState> {
  await requireAdmin();
  const user = await getUser(String(fd.get("userId") ?? ""));
  if (!user) return { error: "User not found." };
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  if (!EMAIL.test(email)) return { error: "Enter a valid email address.", email };
  if (email === user.email) return { error: "That is already this user's email.", email };
  const r = await adminSetEmail(user.user_id, email);
  if (r.error) return { error: r.error, email };
  revalidatePath("/admin", "layout");
  return { ok: `Email changed. They now sign in with ${email}.`, email };
}

export async function changePasswordAction(_prev: AccountState, fd: FormData): Promise<AccountState> {
  const admin = await requireAdmin();
  const user = await getUser(String(fd.get("userId") ?? ""));
  if (!user) return { error: "User not found." };
  const password = String(fd.get("password") ?? "");
  if (password.length < 8) return { error: "Password must be at least 8 characters." };
  if (password.length > 128) return { error: "Password can be at most 128 characters." };
  const r = await adminSetPassword(admin.id, user.user_id, password);
  if (r.error) return { error: r.error };
  return { ok: user.user_id === admin.id ? "Your password was changed." : "Password changed. The user has been signed out and needs the new password to sign in." };
}

export async function setFeedbackStatusAction(fd: FormData) {
  await requireAdmin();
  const id = String(fd.get("feedbackId") ?? "");
  const status = fd.get("status") as FeedbackStatus;
  if (!isUuid(id) || !FEEDBACK_STATUSES.includes(status)) return;
  await setFeedbackStatus(id, status);
  revalidatePath("/admin", "layout");
}
