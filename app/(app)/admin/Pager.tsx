import Link from "next/link";

/** Newer / older links for a list that's split into pages. */
export function Pager({ path, params, page, more }: { path: string; params: Record<string, string>; page: number; more: boolean }) {
  if (page === 1 && !more) return null;
  const href = (p: number) => `${path}?${new URLSearchParams({ ...params, page: String(p) })}`;
  return (
    <p className="filters">
      {page > 1 && <Link className="btn small" href={href(page - 1)}>Previous</Link>}
      {more && <Link className="btn small" href={href(page + 1)}>Next</Link>}
    </p>
  );
}
