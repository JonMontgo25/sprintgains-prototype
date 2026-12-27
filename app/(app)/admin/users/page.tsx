import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { fmtStamp, listUsers, pageNumber } from "@/lib/admin";
import { userTimezone } from "@/lib/data";
import { Pager } from "../Pager";

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<{ q?: string | string[]; page?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = String(sp.q ?? "").trim();
  const page = pageNumber(sp.page);
  const [{ rows, more }, tz] = await Promise.all([listUsers(q, page), userTimezone()]);

  return (
    <div className="stack">
      <h1>Users</h1>
      <form className="search" action="/admin/users">
        <input type="search" name="q" defaultValue={q} placeholder="Name or email" aria-label="Search users by name or email" />
        <button className="btn">Search</button>
      </form>
      {rows.length === 0 && <p className="card muted">No users found.</p>}
      <ul className="admin-list">
        {rows.map((u) => (
          <li key={u.user_id}>
            <Link className="card user-row" href={`/admin/users/${u.user_id}`}>
              <span><strong>{u.firstname} {u.lastname}</strong><br /><span className="muted small">{u.email}</span></span>
              <span className="small">Last active<br />{fmtStamp(u.last_seen_at, tz)}</span>
              <span className="small">Joined<br />{fmtStamp(u.created_date, tz)}</span>
              <span className="small">{u.sprints} {u.sprints === 1 ? "sprint" : "sprints"}<br />{u.logged} of {u.planned} activities logged</span>
            </Link>
          </li>
        ))}
      </ul>
      <Pager path="/admin/users" params={q ? { q } : {}} page={page} more={more} />
    </div>
  );
}
