import { addDays, ISODate, sprintDays } from "./dates";

// Rules for copying activities, days and weeks inside one sprint. Used by the
// planner and the saved sprint pages, so both offer the same choices.

export const MAX_PER_DAY = 2;

/** A planned activity, reduced to what copying needs. */
export type CopyItem = { id: string; date: ISODate; label: string };

export type CopySource =
  | { kind: "activity"; id: string }
  | { kind: "day"; date: ISODate }
  | { kind: "week"; week: 1 | 2 };

/** One activity to copy and the day the copy goes on. */
export type Copy = { id: string; date: ISODate };

export type CopyTarget = {
  date: ISODate;
  adds: CopyItem[];
  existing: CopyItem[];
  /** The day being copied, which can't also be a target. */
  isSource: boolean;
  /** False when the copy would take the day past the limit. */
  fits: boolean;
};

/** The days a source can be copied to, and what each one would get. */
export function copyTargets(source: CopySource, items: CopyItem[], start: ISODate): CopyTarget[] {
  const on = (d: ISODate) => items.filter((i) => i.date === d);
  const target = (date: ISODate, adds: CopyItem[], isSource = false): CopyTarget => {
    const existing = on(date);
    return { date, adds, existing, isSource, fits: !isSource && existing.length + adds.length <= MAX_PER_DAY };
  };
  const days = sprintDays(start);

  if (source.kind === "activity") {
    const adds = items.filter((i) => i.id === source.id);
    return days.map((d) => target(d, adds));
  }
  if (source.kind === "day") {
    const adds = on(source.date);
    return days.map((d) => target(d, adds, d === source.date));
  }
  const [from, shift] = source.week === 1 ? [days.slice(0, 7), 7] : [days.slice(7), -7];
  return from.map((d) => target(addDays(d, shift), on(d))).filter((t) => t.adds.length > 0);
}
