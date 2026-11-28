import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createNeonAuth } from "@neon/auth/next/server";
import { one, query, pgCode } from "./db";

/**
 * Sign-in is handled by Neon Auth. Our own app_user row (first and last
 * name) shares the Neon Auth user id.
 *
 * For local development without Neon, SPRINTGAINS_DEV_AUTH=1 swaps in a
 * fake sign-in that trusts the email address. It is refused in production.
 */

export type User = { id: string; email: string; firstname: string; lastname: string };
type Result = { error?: string };

const DEV_COOKIE = "sg_dev_user";

function devAuth() {
  if (process.env.SPRINTGAINS_DEV_AUTH !== "1") return false;
  if (process.env.NODE_ENV === "production") throw new Error("SPRINTGAINS_DEV_AUTH must not be used in production");
  return true;
}

let neonAuth: ReturnType<typeof createNeonAuth> | null = null;
export function auth() {
  neonAuth ??= createNeonAuth({
    baseUrl: process.env.NEON_AUTH_BASE_URL!,
    cookies: { secret: process.env.NEON_AUTH_COOKIE_SECRET! },
  });
  return neonAuth;
}

async function sessionUserId(): Promise<{ id: string; email: string; name?: string } | null> {
  if (devAuth()) {
    const id = (await cookies()).get(DEV_COOKIE)?.value;
    if (!id) return null;
    const u = await one<{ email: string }>("SELECT email FROM sprintgains.app_user WHERE user_id = $1", [id]);
    return u ? { id, email: u.email } : null;
  }
  const { data } = await auth().getSession();
  const u = data?.user;
  return u ? { id: u.id, email: u.email, name: u.name } : null;
}

/** The signed-in user, or null. Cached for the length of one request. */
export const currentUser = cache(async (): Promise<User | null> => {
  const s = await sessionUserId();
  if (!s) return null;
  let u = await one<User>(
    "SELECT user_id AS id, email, firstname, lastname FROM sprintgains.app_user WHERE user_id = $1",
    [s.id],
  );
  if (!u) {
    // Signed up in Neon Auth but the profile row is missing (e.g. a failed
    // write during sign-up). Recreate it from the auth name.
    const [first, ...rest] = (s.name ?? s.email.split("@")[0]).split(" ");
    await query(
      "INSERT INTO sprintgains.app_user (user_id, email, firstname, lastname) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING",
      [s.id, s.email, first || "Athlete", rest.join(" ") || "-"],
    );
    u = { id: s.id, email: s.email, firstname: first || "Athlete", lastname: rest.join(" ") || "-" };
  }
  return u;
});

export async function requireUser(): Promise<User> {
  const u = await currentUser();
  if (!u) redirect("/sign-in");
  return u;
}

function authErrorMessage(e: { message?: string; code?: string; status?: number } | null | undefined, fallback: string) {
  const text = `${e?.code ?? ""} ${e?.message ?? ""}`.toLowerCase();
  if (text.includes("already") || text.includes("exists")) return "That email is already in use. Try signing in instead.";
  if (text.includes("invalid email or password") || text.includes("invalid_email_or_password") || e?.status === 401)
    return "That email or password is incorrect.";
  if (text.includes("password") && (text.includes("short") || text.includes("min"))) return "Password must be at least 8 characters.";
  return e?.message || fallback;
}

export async function signUp(firstname: string, lastname: string, email: string, password: string): Promise<Result> {
  if (devAuth()) {
    const exists = await one("SELECT 1 FROM sprintgains.app_user WHERE lower(email) = lower($1)", [email]);
    if (exists) return { error: "That email is already in use. Try signing in instead." };
    const id = crypto.randomUUID();
    await query("INSERT INTO sprintgains.app_user (user_id, email, firstname, lastname) VALUES ($1,$2,$3,$4)", [id, email, firstname, lastname]);
    (await cookies()).set(DEV_COOKIE, id, { httpOnly: true, sameSite: "lax", path: "/" });
    return {};
  }

  const { data, error } = await auth().signUp.email({ email, password, name: `${firstname} ${lastname}` });
  if (error) return { error: authErrorMessage(error, "We couldn't create your account. Please try again.") };
  const id = data?.user?.id;
  if (id) {
    try {
      await query("INSERT INTO sprintgains.app_user (user_id, email, firstname, lastname) VALUES ($1,$2,$3,$4)", [id, email, firstname, lastname]);
    } catch (e) {
      if (pgCode(e) !== "23505") throw e;
    }
  }
  return {};
}

export async function signIn(email: string, password: string): Promise<Result> {
  if (devAuth()) {
    const u = await one<{ user_id: string }>("SELECT user_id FROM sprintgains.app_user WHERE lower(email) = lower($1)", [email]);
    if (!u || !password) return { error: "That email or password is incorrect." };
    (await cookies()).set(DEV_COOKIE, u.user_id, { httpOnly: true, sameSite: "lax", path: "/" });
    return {};
  }
  const { error } = await auth().signIn.email({ email, password });
  if (error) return { error: authErrorMessage(error, "We couldn't sign you in. Please try again.") };
  return {};
}

export async function signOut() {
  if (devAuth()) {
    (await cookies()).delete(DEV_COOKIE);
    return;
  }
  await auth().signOut();
}
