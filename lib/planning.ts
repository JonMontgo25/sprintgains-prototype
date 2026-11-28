import { addDays, ISODate, mondayOf, nextMondayOnOrAfter } from "./dates";

/**
 * Mondays a new sprint may start on. The earliest is this week's Monday, or
 * the Monday after the previous sprint ended if that's later. The first
 * allowed Monday is the default.
 */
export function allowedStartMondays(today: ISODate, previousEnd: ISODate | null, count = 12): ISODate[] {
  let first = mondayOf(today);
  if (previousEnd) {
    const afterPrev = nextMondayOnOrAfter(addDays(previousEnd, 1));
    if (afterPrev > first) first = afterPrev;
  }
  return Array.from({ length: count }, (_, i) => addDays(first, i * 7));
}
