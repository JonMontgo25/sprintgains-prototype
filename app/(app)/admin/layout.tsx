import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import "./admin.css";

export const metadata = { title: "Admin · SprintGains" };

// Layouts don't re-run on every navigation, so each admin page also calls requireAdmin().
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="stack">
      <nav className="admin-nav" aria-label="Admin">
        <Link href="/admin">Overview</Link>
        <Link href="/admin/users">Users</Link>
        <Link href="/admin/feedback">Feedback</Link>
      </nav>
      {children}
    </div>
  );
}
