import Link from "next/link";

export default function NotFound() {
  return (
    <main className="page">
      <h1>Not found</h1>
      <p>We couldn&apos;t find that page.</p>
      <p><Link href="/">Go to the Dashboard</Link></p>
    </main>
  );
}
