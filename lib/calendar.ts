import { formatDateOnly, parseDateOnly } from "./league";

/** Practice day window: 9:00 → 24:00 (slot start hours 9–23). */
export const DAY_START_HOUR = 9;
export const DAY_END_HOUR = 24;
export const PRACTICE_HOURS = Array.from(
  { length: DAY_END_HOUR - DAY_START_HOUR },
  (_, i) => DAY_START_HOUR + i,
);

export function startOfWeekMonday(dateIso: string): string {
  const date = parseDateOnly(dateIso);
  const day = date.getUTCDay(); // 0 Sun … 6 Sat
  const offset = day === 0 ? -6 : 1 - day;
  date.setUTCDate(date.getUTCDate() + offset);
  return formatDateOnly(date);
}

export function addDays(dateIso: string, days: number): string {
  const date = parseDateOnly(dateIso);
  date.setUTCDate(date.getUTCDate() + days);
  return formatDateOnly(date);
}

export function weekDates(weekStartIso: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(weekStartIso, i));
}

export function todayIso(): string {
  const now = new Date();
  return formatDateOnly(
    new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())),
  );
}

export function formatHourLabel(hour: number): string {
  if (hour === 0 || hour === 24) return "12am";
  if (hour === 12) return "12pm";
  if (hour > 12) return `${hour - 12}pm`;
  return `${hour}am`;
}

export function formatHourRange(hour: number): string {
  return `${formatHourLabel(hour)} – ${formatHourLabel(hour + 1 === 24 ? 24 : hour + 1)}`;
}

export function formatWeekRange(weekStartIso: string): string {
  const end = addDays(weekStartIso, 6);
  const startDate = parseDateOnly(weekStartIso);
  const endDate = parseDateOnly(end);
  const startFmt = new Intl.DateTimeFormat("en-CA", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(startDate);
  const endFmt = new Intl.DateTimeFormat("en-CA", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(endDate);
  return `${startFmt} – ${endFmt}`;
}

export function weekdayShort(dateIso: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    weekday: "short",
    timeZone: "UTC",
  }).format(parseDateOnly(dateIso));
}

export function formatDisplayDay(dateIso: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    weekday: "long",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(parseDateOnly(dateIso));
}

export function dayNumber(dateIso: string): string {
  return String(parseDateOnly(dateIso).getUTCDate());
}

export type DaySlotMap = Record<string, number[]>;

export function dayBlockState(
  blockedHours: number[] | undefined,
): "open" | "partial" | "blocked" {
  if (!blockedHours || blockedHours.length === 0) return "open";
  if (blockedHours.length >= PRACTICE_HOURS.length) return "blocked";
  return "partial";
}

export function datesInRange(a: string, b: string): string[] {
  const start = a <= b ? a : b;
  const end = a <= b ? b : a;
  const out: string[] = [];
  let cursor = start;
  while (cursor <= end) {
    out.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return out;
}
