import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await currentUser()) redirect("/");
  return (
    <main className="auth">
      <p className="brand big">SprintGains</p>
      <p className="muted">Plan two-week training sprints, log every workout, and get better each sprint.</p>
      {children}
      <p className="muted small browser-only"><Link href="/install">Put SprintGains on your phone</Link></p>
    </main>
  );
}
