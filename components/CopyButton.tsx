"use client";

import { useState, useTransition } from "react";
import { copyActivitiesAction } from "@/app/actions";
import { CopyDialog } from "@/components/CopyDialog";
import type { Copy, CopyItem, CopySource } from "@/lib/copy";
import type { ISODate } from "@/lib/dates";

/** Copies part of a saved sprint that hasn't started yet. */
export function CopyButton({ sprintId, start, source, items, children }: { sprintId: string; start: ISODate; source: CopySource; items: CopyItem[]; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [done, setDone] = useState<string>();
  const [pending, startTransition] = useTransition();

  function copy(copies: Copy[], days: number) {
    startTransition(async () => {
      const result = await copyActivitiesAction(sprintId, copies);
      if (result?.error) return setError(result.error);
      setOpen(false);
      setDone(`Copied to ${days} ${days === 1 ? "day" : "days"}.`);
    });
  }

  return (
    <>
      <button type="button" className="btn small" onClick={() => { setError(undefined); setDone(undefined); setOpen(true); }}>{children}</button>
      <span role="status" className="muted small copy-done">{done}</span>
      {open && <CopyDialog source={source} items={items} start={start} onCopy={copy} onClose={() => setOpen(false)} pending={pending} error={error} />}
    </>
  );
}
