const DAY = 86_400_000;
const at = (y: number, month: number, day: number) => Date.UTC(y, month - 1, day), weekday = (t: number) => new Date(t).getUTCDay();
/** The nth Monday (1) or Thursday (4) of a month. */
const nth = (y: number, month: number, n: number, wanted: number) => at(y, month, 1 + ((wanted - weekday(at(y, month, 1)) + 7) % 7) + (n - 1) * 7);
/** A holiday on a Saturday is kept on Friday, and one on a Sunday on Monday. */
const kept = (t: number) => t + (weekday(t) === 6 ? -DAY : weekday(t) === 0 ? DAY : 0);
const lastMonday = (y: number, month: number) => { const end = at(y, month + 1, 1) - DAY; return end - ((weekday(end) + 6) % 7) * DAY; };
/** Federal holidays, 5 U.S.C. 6103. */
const holidays = (y: number) => [kept(at(y, 1, 1)), nth(y, 1, 3, 1), nth(y, 2, 3, 1), lastMonday(y, 5), kept(at(y, 6, 19)), kept(at(y, 7, 4)), nth(y, 9, 1, 1), nth(y, 10, 2, 1), kept(at(y, 11, 11)), nth(y, 11, 4, 4), kept(at(y, 12, 25)), kept(at(y + 1, 1, 1))];

/** True when a federal office works on this day, such as "2027-01-04". */
export function isWorkday(day: string): boolean {
  const t = Date.parse(`${day}T00:00:00Z`);
  return weekday(t) !== 0 && weekday(t) !== 6 && !holidays(Number(day.slice(0, 4))).includes(t);
}
