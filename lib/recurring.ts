import { PRACTICE_HOURS, weekDates, type DaySlotMap } from "@/lib/calendar";
import { parseDateOnly } from "@/lib/league";

/** 0=Mon … 6=Sun (matches weekDates order). */
export const WEEKDAY_LABELS = [
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
  "Sun",
] as const;

export type RecurringMap = Record<number, number[]>; // weekday → hours

export function mondayBasedWeekday(dateIso: string): number {
  const utcDay = parseDateOnly(dateIso).getUTCDay(); // 0 Sun … 6 Sat
  return utcDay === 0 ? 6 : utcDay - 1;
}

export function expandRecurringToWeek(
  weekStart: string,
  recurring: RecurringMap,
): DaySlotMap {
  const days = weekDates(weekStart);
  const out: DaySlotMap = {};
  days.forEach((day, weekday) => {
    const hours = recurring[weekday] ?? [];
    if (hours.length > 0) out[day] = [...hours].sort((a, b) => a - b);
  });
  return out;
}

/** Merge one-off slots with recurring. `available` one-offs clear a recurring block. */
export function mergeEffectiveBlocks(
  weekStart: string,
  oneOffRows: { day: string; hour: number; status: string }[],
  recurring: RecurringMap,
): DaySlotMap {
  const recurringWeek = expandRecurringToWeek(weekStart, recurring);
  const available = new Set<string>();
  const blocked = new Set<string>();

  for (const [day, hours] of Object.entries(recurringWeek)) {
    for (const hour of hours) blocked.add(`${day}:${hour}`);
  }

  for (const row of oneOffRows) {
    const key = `${row.day}:${row.hour}`;
    if (row.status === "available") {
      available.add(key);
      blocked.delete(key);
    } else if (row.status === "blocked") {
      if (!available.has(key)) blocked.add(key);
    }
  }

  const out: DaySlotMap = {};
  for (const key of blocked) {
    if (available.has(key)) continue;
    const [day, hourStr] = key.split(":");
    const hour = Number(hourStr);
    if (!out[day]) out[day] = [];
    out[day].push(hour);
  }
  for (const day of Object.keys(out)) {
    out[day].sort((a, b) => a - b);
  }
  return out;
}

export function rowsToRecurringMap(
  rows: { weekday: number; hour: number }[],
): RecurringMap {
  const map: RecurringMap = {};
  for (const row of rows) {
    if (row.weekday < 0 || row.weekday > 6) continue;
    if (!PRACTICE_HOURS.includes(row.hour)) continue;
    if (!map[row.weekday]) map[row.weekday] = [];
    map[row.weekday].push(row.hour);
  }
  for (const weekday of Object.keys(map)) {
    map[Number(weekday)].sort((a, b) => a - b);
  }
  return map;
}

export function recurringToCells(
  recurring: RecurringMap,
): { weekday: number; hour: number }[] {
  const cells: { weekday: number; hour: number }[] = [];
  for (const [weekdayStr, hours] of Object.entries(recurring)) {
    const weekday = Number(weekdayStr);
    for (const hour of hours) cells.push({ weekday, hour });
  }
  return cells;
}

/** League nights lock the full practice window (9am–12am). */
export function applyLeagueDayBlocks(
  slots: DaySlotMap,
  leagueDays: Iterable<string>,
): DaySlotMap {
  const out: DaySlotMap = { ...slots };
  for (const day of leagueDays) {
    out[day] = [...PRACTICE_HOURS];
  }
  return out;
}
