"use server";

import { redirect } from "next/navigation";
import type { FormState } from "@/app/actions";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { FEEDBACK_MAX } from "./limits";

export async function submitFeedbackAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const message = String(fd.get("message") ?? "").replace(/\r\n/g, "\n").trim();
  if (!message) return { error: "Write something before sending your feedback." };
  if ([...message].length > FEEDBACK_MAX) return { error: `Feedback can be at most ${FEEDBACK_MAX} characters.` };
  await query("INSERT INTO sprintgains.feedback (user_id, message) VALUES ($1,$2)", [user.id, message]);
  redirect("/feedback?sent=1");
}
