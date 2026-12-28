import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { signOutAction } from "../(auth)/actions";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <>
      <header className="topbar">
        <Link href="/" className="brand">SprintGains</Link>
        <nav>
          <Link href="/">Dashboard</Link>
          <Link href="/sprint">Sprint</Link>
          <Link href="/retro">Retro</Link>
          <Link href="/history">Past sprints</Link>
          <Link href="/feedback">Feedback</Link>
        </nav>
        <details className="menu">
          <summary aria-label="Options">{user.firstname} ▾</summary>
          <div className="menu-panel">
            <p className="muted small">{user.email}</p>
            {user.isAdmin && <Link href="/admin">Admin dashboard</Link>}
            <Link href="/install" className="browser-only">Get the phone app</Link>
            <form action={signOutAction}>
              <button className="btn small">Sign out</button>
            </form>
          </div>
        </details>
      </header>
      <main className="page">{children}</main>
    </>
  );
}
