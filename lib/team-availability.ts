import { PRACTICE_HOURS, type DaySlotMap } from "@/lib/calendar";

export type CellMerge = {
  day: string;
  hour: number;
  total: number;
  blocked: number;
  available: number;
};

export type TeamMergeMap = Record<string, CellMerge>; // key `${day}:${hour}`

/** green available · yellow ~2/6 out · orange ~3/6 out · grey all out */
export type MergeHeat = "green" | "yellow" | "orange" | "grey";

export function buildTeamMerge(
  rosterSize: number,
  blockedByPlayer: DaySlotMap[],
  days: string[],
): TeamMergeMap {
  const blockedCounts = new Map<string, number>();

  for (const playerSlots of blockedByPlayer) {
    for (const day of days) {
      const hours = playerSlots[day] ?? [];
      for (const hour of hours) {
        const key = `${day}:${hour}`;
        blockedCounts.set(key, (blockedCounts.get(key) ?? 0) + 1);
      }
    }
  }

  const merge: TeamMergeMap = {};
  for (const day of days) {
    for (const hour of PRACTICE_HOURS) {
      const key = `${day}:${hour}`;
      const blocked = blockedCounts.get(key) ?? 0;
      const available = Math.max(0, rosterSize - blocked);
      merge[key] = { day, hour, total: rosterSize, blocked, available };
    }
  }
  return merge;
}

/**
 * Color by share unavailable (blocked / total):
 * - 0/6 → green (available)
 * - ~2/6 → yellow (partial)
 * - ~3/6+ → orange
 * - 6/6 → grey (not available)
 */
export function mergeHeat(blocked: number, total: number): MergeHeat {
  if (total <= 0) return "grey";
  if (blocked <= 0) return "green";
  if (blocked >= total) return "grey";

  const ratio = blocked / total;
  // 2/6 ≈ 0.333 → yellow; 3/6 = 0.5 → orange
  if (ratio <= 2 / 6 + 1e-9) return "yellow";
  return "orange";
}

export function dayOpenScore(
  merge: TeamMergeMap,
  day: string,
): { bestAvailable: number; worstBlocked: number; total: number } {
  let bestAvailable = 0;
  let worstBlocked = 0;
  let total = 0;
  for (const hour of PRACTICE_HOURS) {
    const cell = merge[`${day}:${hour}`];
    if (!cell) continue;
    total = cell.total;
    if (cell.available > bestAvailable) bestAvailable = cell.available;
    if (cell.blocked > worstBlocked) worstBlocked = cell.blocked;
  }
  return { bestAvailable, worstBlocked, total };
}
