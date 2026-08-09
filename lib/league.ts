export const LEAGUE_START = "2026-09-18";
export const LEAGUE_END = "2026-12-11";
export const MIN_ROSTER = 6;

/** Inclusive Friday dates between start and end (YYYY-MM-DD). */
export function generateFridayDates(
  start = LEAGUE_START,
  end = LEAGUE_END,
): string[] {
  const dates: string[] = [];
  const cursor = parseDateOnly(start);
  const endDate = parseDateOnly(end);

  while (cursor.getUTCDay() !== 5) {
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  while (cursor.getTime() <= endDate.getTime()) {
    dates.push(formatDateOnly(cursor));
    cursor.setUTCDate(cursor.getUTCDate() + 7);
  }

  return dates;
}

export function parseDateOnly(value: string): Date {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function formatDateOnly(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatDisplayDate(value: string): string {
  const date = parseDateOnly(value);
  return new Intl.DateTimeFormat("en-CA", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function weekLabel(value: string, index: number): string {
  return `Week ${index + 1} · ${formatDisplayDate(value)}`;
}

/** Season Fridays that fall inside a week (display even before DB seed). */
export function seasonLeagueDaysInWeek(weekDays: string[]): string[] {
  const season = new Set(generateFridayDates());
  return weekDays.filter((day) => season.has(day));
}

export type LeagueDayInfo = {
  eventId: string | null;
  eventDate: string;
  /** Personal: current player marked out */
  isOut?: boolean;
  /** Team: cores/captains out count */
  outCount?: number;
  /** Team: names marked out */
  outNames?: string[];
};
