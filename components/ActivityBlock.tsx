import Link from "next/link";
import { Activity, RESULT_LABEL, targetLabel, typeLabel } from "@/lib/data";

export function ResultBadge({ result }: { result: Activity["result"] }) {
  return <span className={`badge r-${result ?? "none"}`}>{RESULT_LABEL[result ?? "none"]}</span>;
}

/** An activity shown as a block: name, type, target and result. */
export function ActivityBlock({
  a,
  logHref,
  large = false,
  showNotes = false,
  children,
}: {
  a: Activity;
  logHref?: string;
  large?: boolean;
  showNotes?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div className={`activity r-${a.result ?? "none"}${large ? " large" : ""}`}>
      <div className="activity-head">
        <strong>{a.activity_name}</strong>
        <ResultBadge result={a.result} />
      </div>
      <div className="activity-meta">
        {typeLabel(a)} · {targetLabel(a)}
      </div>
      {showNotes && a.notes && <p className="notes">{a.notes}</p>}
      {(logHref || children) && (
        <div className="activity-actions">
          {logHref && (
            <Link className="btn primary small" href={logHref}>
              {a.result ? "Change result" : "Log result"}
            </Link>
          )}
          {children}
        </div>
      )}
    </div>
  );
}

/** A compact chip for calendars and lists. */
export function ActivityChip({ a }: { a: Activity }) {
  return (
    <span className={`chip r-${a.result ?? "none"}`} title={`${a.activity_name} – ${RESULT_LABEL[a.result ?? "none"]}`}>
      {a.activity_name} <span className="chip-target">{targetLabel(a)}</span>
    </span>
  );
}
