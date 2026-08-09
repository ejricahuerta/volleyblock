import { and, eq, gte, lte } from "drizzle-orm";
import { db } from "@/db";
import { practiceSlots, recurringBlocks } from "@/db/schema";
import { weekDates, type DaySlotMap } from "@/lib/calendar";
import { seasonLeagueDaysInWeek } from "@/lib/league";
import {
  applyLeagueDayBlocks,
  mergeEffectiveBlocks,
  rowsToRecurringMap,
  type RecurringMap,
} from "@/lib/recurring";

function leagueDaysForWeek(weekStart: string): string[] {
  return seasonLeagueDaysInWeek(weekDates(weekStart));
}

export async function loadPlayerEffectiveSlots(
  playerId: string,
  weekStart: string,
  weekEnd: string,
): Promise<{ slots: DaySlotMap; recurring: RecurringMap }> {
  const [oneOff, recurringRows] = await Promise.all([
    db
      .select()
      .from(practiceSlots)
      .where(
        and(
          eq(practiceSlots.playerId, playerId),
          gte(practiceSlots.day, weekStart),
          lte(practiceSlots.day, weekEnd),
        ),
      ),
    db
      .select()
      .from(recurringBlocks)
      .where(eq(recurringBlocks.playerId, playerId)),
  ]);

  const recurring = rowsToRecurringMap(recurringRows);
  const merged = mergeEffectiveBlocks(weekStart, oneOff, recurring);
  const slots = applyLeagueDayBlocks(merged, leagueDaysForWeek(weekStart));
  return { slots, recurring };
}

export async function loadRosterEffectiveSlotMaps(
  playerIds: string[],
  weekStart: string,
  weekEnd: string,
): Promise<DaySlotMap[]> {
  if (playerIds.length === 0) return [];

  const leagueDays = leagueDaysForWeek(weekStart);

  const [oneOff, recurringRows] = await Promise.all([
    db
      .select()
      .from(practiceSlots)
      .where(
        and(
          gte(practiceSlots.day, weekStart),
          lte(practiceSlots.day, weekEnd),
        ),
      ),
    db.select().from(recurringBlocks),
  ]);

  return playerIds.map((playerId) => {
    const playerOneOff = oneOff.filter((row) => row.playerId === playerId);
    const playerRecurring = rowsToRecurringMap(
      recurringRows.filter((row) => row.playerId === playerId),
    );
    const merged = mergeEffectiveBlocks(
      weekStart,
      playerOneOff,
      playerRecurring,
    );
    return applyLeagueDayBlocks(merged, leagueDays);
  });
}
