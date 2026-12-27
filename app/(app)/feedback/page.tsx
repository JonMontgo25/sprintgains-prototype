import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { FeedbackForm } from "./FeedbackForm";

export const metadata = { title: "Feedback · SprintGains" };

export default async function FeedbackPage({ searchParams }: { searchParams: Promise<{ sent?: string }> }) {
  const [user, { sent }] = await Promise.all([requireUser(), searchParams]);

  return (
    <div className="stack narrow">
      <h1>Feedback</h1>
      {sent ? (
        <div className="card callout success" role="status">
          <p>Thanks, {user.firstname}. Your feedback has been sent.</p>
          <Link className="btn" href="/feedback">Send more feedback</Link>
        </div>
      ) : (
        <>
          <p className="muted">What would make SprintGains better for you? Ideas, problems and anything that confused you all help. Your name and email are sent with it.</p>
          <FeedbackForm />
        </>
      )}
    </div>
  );
}
