import "server-only";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { createNeonAuth } from "@neon/auth/next/server";
import { one, query, pgCode } from "./db";

/**
 * Sign-in is handled by Neon Auth. Our own app_user row (first and last
 * name) shares the Neon Auth user id.
 *
 * For local development without Neon, SPRINTGAINS_DEV_AUTH=1 swaps in a
 * fake sign-in that trusts the email address. It is refused in production.
 *
 * Admins are users whose Neon Auth role is "admin" (Neon Console → Auth →
 * Users → Make admin). Locally, SPRINTGAINS_DEV_ADMIN_EMAIL names the admin.
 */

export type User = { id: string; email: string; firstname: string; lastname: string; isAdmin: boolean };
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

type AdminCall<T> = (args: T) => Promise<{ error: { message?: string; code?: string } | null }>;
type AdminApi = {
  updateUser: AdminCall<{ userId: string; data: { email: string } }>;
  setUserPassword: AdminCall<{ userId: string; newPassword: string }>;
  revokeUserSessions: AdminCall<{ userId: string }>;
};

/** Neon Auth's admin calls. The SDK has them but leaves their type as unknown. */
function adminApi() {
  return auth().admin as AdminApi;
}

type SessionUser = { id: string; email: string; name?: string; isAdmin: boolean };

/** Neon Auth stores one role or a comma-separated list. */
function hasAdminRole(role: unknown) {
  return typeof role === "string" && role.split(",").some((r) => r.trim() === "admin");
}

/** With fresh, Neon Auth is asked directly instead of trusting the 5-minute session cookie. */
async function sessionUser(fresh = false): Promise<SessionUser | null> {
  if (devAuth()) {
    const id = (await cookies()).get(DEV_COOKIE)?.value;
    if (!id) return null;
    const u = await one<{ email: string }>("SELECT email FROM sprintgains.app_user WHERE user_id = $1", [id]);
    return u ? { id, email: u.email, isAdmin: u.email === process.env.SPRINTGAINS_DEV_ADMIN_EMAIL } : null;
  }
  const { data } = await auth().getSession(fresh ? { query: { disableCookieCache: "true" } } : undefined);
  const u = data?.user;
  return u ? { id: u.id, email: u.email, name: u.name, isAdmin: hasAdminRole((u as { role?: unknown }).role) } : null;
}

/** The signed-in user, or null. Cached for the length of one request. */
export const currentUser = cache(async (): Promise<User | null> => {
  const s = await sessionUser();
  if (!s) return null;
  const u = await one<Omit<User, "isAdmin"> & { seen_recently: boolean }>(
    `SELECT user_id AS id, email, firstname, lastname, last_seen_at > now() - interval '15 minutes' AS seen_recently
     FROM sprintgains.app_user WHERE user_id = $1`,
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
    return { id: s.id, email: s.email, firstname: first || "Athlete", lastname: rest.join(" ") || "-", isAdmin: s.isAdmin };
  }
  if (!u.seen_recently) await query("UPDATE sprintgains.app_user SET last_seen_at = now() WHERE user_id = $1", [s.id]);
  return { id: u.id, email: u.email, firstname: u.firstname, lastname: u.lastname, isAdmin: s.isAdmin };
});

export async function requireUser(): Promise<User> {
  const u = await currentUser();
  if (!u) redirect("/sign-in");
  return u;
}

/**
 * For every admin page and action: the signed-in admin. Anyone else gets the
 * normal "not found" page. Checks the role with Neon Auth each time, so
 * removing someone's admin role takes effect immediately.
 */
export const requireAdmin = cache(async (): Promise<User> => {
  const user = await requireUser();
  const s = await sessionUser(true);
  if (!s?.isAdmin || s.id !== user.id) notFound();
  return user;
});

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

/* Admin: change another user's sign-in details. Neon Auth checks the caller's
   admin role itself as well. Callers must have passed requireAdmin(). */

export async function adminSetEmail(userId: string, email: string): Promise<Result> {
  const taken = await one("SELECT 1 FROM sprintgains.app_user WHERE lower(email) = lower($1) AND user_id <> $2", [email, userId]);
  if (taken) return { error: "Another account already uses that email." };
  if (!devAuth()) {
    const { error } = await adminApi().updateUser({ userId, data: { email } });
    if (error) {
      const text = `${error.code ?? ""} ${error.message ?? ""}`.toLowerCase();
      return { error: text.includes("exist") ? "Another account already uses that email." : error.message || "The email couldn't be changed. Please try again." };
    }
  }
  await query("UPDATE sprintgains.app_user SET email = $2 WHERE user_id = $1", [userId, email]);
  return {};
}

/** Sets a new password and, unless it's the admin's own account, signs the user out everywhere. */
export async function adminSetPassword(adminId: string, userId: string, newPassword: string): Promise<Result> {
  if (devAuth()) return {};
  const { error } = await adminApi().setUserPassword({ userId, newPassword });
  if (error) return { error: error.message || "The password couldn't be changed. Please try again." };
  if (userId !== adminId) {
    const { error: revokeError } = await adminApi().revokeUserSessions({ userId });
    if (revokeError) return { error: "The password was changed, but the user is still signed in on their devices. Save it again to retry signing them out." };
  }
  return {};
}
