// Calendar dates are handled as 'YYYY-MM-DD' strings. All math is done in UTC
// on those strings, so the server's own timezone never matters.

export type ISODate = string;

export const DEFAULT_TZ = "America/Chicago";

export function todayIn(tz: string): ISODate {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  } catch {
    return new Intl.DateTimeFormat("en-CA", { timeZone: DEFAULT_TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  }
}

function toUTC(d: ISODate): Date {
  return new Date(`${d}T00:00:00Z`);
}

function fromUTC(d: Date): ISODate {
  return d.toISOString().slice(0, 10);
}

export function isISODate(s: unknown): s is ISODate {
  return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(toUTC(s).getTime()) && fromUTC(toUTC(s)) === s;
}

export function addDays(d: ISODate, n: number): ISODate {
  const x = toUTC(d);
  x.setUTCDate(x.getUTCDate() + n);
  return fromUTC(x);
}

export function daysBetween(a: ISODate, b: ISODate): number {
  return Math.round((toUTC(b).getTime() - toUTC(a).getTime()) / 86_400_000);
}

/** 1 = Monday ... 7 = Sunday */
export function isoWeekday(d: ISODate): number {
  const w = toUTC(d).getUTCDay();
  return w === 0 ? 7 : w;
}

export function isMonday(d: ISODate) {
  return isoWeekday(d) === 1;
}

/** The Monday on or before d. */
export function mondayOf(d: ISODate): ISODate {
  return addDays(d, 1 - isoWeekday(d));
}

/** The Monday on or after d. */
export function nextMondayOnOrAfter(d: ISODate): ISODate {
  return isMonday(d) ? d : addDays(mondayOf(d), 7);
}

export function sprintDays(start: ISODate): ISODate[] {
  return Array.from({ length: 14 }, (_, i) => addDays(start, i));
}

export function fmt(d: ISODate, opts: Intl.DateTimeFormatOptions = { weekday: "short", month: "short", day: "numeric" }) {
  return toUTC(d).toLocaleDateString("en-US", { ...opts, timeZone: "UTC" });
}

export function fmtLong(d: ISODate) {
  return fmt(d, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
}

export function fmtRange(start: ISODate, end: ISODate) {
  return `${fmt(start, { month: "short", day: "numeric" })} – ${fmt(end, { month: "short", day: "numeric", year: "numeric" })}`;
}
