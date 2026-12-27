"use client";

import { useEffect, useRef, useState } from "react";
import { FormError } from "@/components/FormError";
import { Copy, CopyItem, CopySource, CopyTarget, copyTargets } from "@/lib/copy";
import { fmt, ISODate } from "@/lib/dates";

function heading(source: CopySource, items: CopyItem[]) {
  if (source.kind === "activity") return `Copy ${items.find((i) => i.id === source.id)?.label ?? "activity"}`;
  if (source.kind === "day") return `Copy ${fmt(source.date)}`;
  return source.week === 1 ? "Copy week 1 to week 2" : "Copy week 2 to week 1";
}

const names = (items: CopyItem[]) => items.map((i) => i.label).join(", ");

/** Pick the days to copy an activity, a day or a week to. Nothing already planned is replaced. */
export function CopyDialog({
  source,
  items,
  start,
  onCopy,
  onClose,
  pending = false,
  error,
}: {
  source: CopySource;
  items: CopyItem[];
  start: ISODate;
  onCopy: (copies: Copy[], days: number) => void;
  onClose: () => void;
  pending?: boolean;
  error?: string;
}) {
  const targets = copyTargets(source, items, start);
  const isWeek = source.kind === "week";
  // A week goes to every empty day unless the user says otherwise.
  const [picked, setPicked] = useState<ISODate[]>(() => (isWeek ? targets.filter((t) => t.fits && t.existing.length === 0).map((t) => t.date) : []));
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.focus(), []);

  const chosen = targets.filter((t) => t.fits && picked.includes(t.date));
  const title = heading(source, items);

  function toggle(d: ISODate) {
    setPicked((p) => (p.includes(d) ? p.filter((x) => x !== d) : [...p, d]));
  }

  function status(t: CopyTarget) {
    if (t.isSource) return "The day you're copying";
    if (!t.fits) return `No room: ${names(t.existing)}`;
    return t.existing.length ? `Already has ${names(t.existing)}` : isWeek ? null : "Rest day";
  }

  const list = (rows: CopyTarget[]) => (
    <div className="copy-days">
      {rows.map((t) => (
        <label key={t.date} className={`copy-day${t.fits ? "" : " off"}`}>
          <input type="checkbox" checked={t.fits && picked.includes(t.date)} disabled={!t.fits || pending} onChange={() => toggle(t.date)} />
          <span>
            <strong>{fmt(t.date)}</strong>
            {isWeek && <span className="copy-adds">{names(t.adds)}</span>}
            {status(t) && <span className="hint">{status(t)}</span>}
          </span>
        </label>
      ))}
    </div>
  );

  return (
    <div className="modal-backdrop">
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="card modal stack"
        onKeyDown={(e) => {
          if (e.key === "Escape" && !pending) onClose();
          // Enter on a checkbox would submit the plan behind this dialog.
          if (e.key === "Enter" && e.target instanceof HTMLInputElement) e.preventDefault();
        }}
      >
        <h2>{title}</h2>
        <p className="muted small">
          {isWeek ? "Untick any day you don't want." : "Choose one or more days."} Copies are added to what&apos;s already planned, up to two activities a day.
        </p>
        {isWeek ? list(targets) : (
          <div className="copy-weeks">
            <div><h3>Week 1</h3>{list(targets.slice(0, 7))}</div>
            <div><h3>Week 2</h3>{list(targets.slice(7))}</div>
          </div>
        )}
        <FormError error={error} />
        <div className="row end copy-actions">
          <button type="button" className="btn" onClick={onClose} disabled={pending}>Cancel</button>
          <button
            type="button"
            className="btn primary"
            disabled={pending || chosen.length === 0}
            onClick={() => onCopy(chosen.flatMap((t) => t.adds.map((a) => ({ id: a.id, date: t.date }))), chosen.length)}
          >
            {pending ? "Copying…" : chosen.length ? `Copy to ${chosen.length} ${chosen.length === 1 ? "day" : "days"}` : "Copy"}
          </button>
        </div>
      </div>
    </div>
  );
}
