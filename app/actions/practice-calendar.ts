"use server";

import { and, eq, gte, inArray, lte } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { practiceSlots, recurringBlocks } from "@/db/schema";
import { PRACTICE_HOURS } from "@/lib/calendar";
import { mondayBasedWeekday } from "@/lib/recurring";
import { getCurrentPlayer, hasTeamAuth } from "@/lib/auth";

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const hourSchema = z.number().int().min(9).max(23);

async function requireAuthedPlayer() {
  if (!(await hasTeamAuth())) {
    throw new Error("Unauthorized");
  }
  const player = await getCurrentPlayer();
  if (!player) {
    throw new Error("Select a player first.");
  }
  return player;
}

function revalidateCalendars() {
  revalidatePath("/me");
  revalidatePath("/");
  revalidatePath("/captain/practice");
}

const cellSchema = z.object({
  day: dateSchema,
  hour: hourSchema,
});

async function loadRecurringSet(playerId: string) {
  const rows = await db
    .select()
    .from(recurringBlocks)
    .where(eq(recurringBlocks.playerId, playerId));
  return new Set(rows.map((row) => `${row.weekday}:${row.hour}`));
}

/** Block specific day×hour cells (week grid drag-select). */
export async function blockPracticeCells(
  cells: { day: string; hour: number }[],
) {
  const player = await requireAuthedPlayer();
  const parsed = cells.map((cell) => cellSchema.parse(cell));
  if (parsed.length === 0) return;

  const map = new Map<string, { day: string; hour: number }>();
  for (const cell of parsed) {
    if (!PRACTICE_HOURS.includes(cell.hour)) continue;
    map.set(`${cell.day}:${cell.hour}`, cell);
  }
  const unique = [...map.values()];
  if (unique.length === 0) return;

  await db
    .insert(practiceSlots)
    .values(
      unique.map((cell) => ({
        playerId: player.id,
        day: cell.day,
        hour: cell.hour,
        status: "blocked" as const,
      })),
    )
    .onConflictDoUpdate({
      target: [
        practiceSlots.playerId,
        practiceSlots.day,
        practiceSlots.hour,
      ],
      set: { status: "blocked" },
    });

  revalidateCalendars();
}

/** Unblock cells. Recurring hours get an `available` override for that date. */
export async function unblockPracticeCells(
  cells: { day: string; hour: number }[],
) {
  const player = await requireAuthedPlayer();
  const parsed = cells.map((cell) => cellSchema.parse(cell));
  if (parsed.length === 0) return;

  const recurringSet = await loadRecurringSet(player.id);

  for (const cell of parsed) {
    const weekday = mondayBasedWeekday(cell.day);
    const isRecurring = recurringSet.has(`${weekday}:${cell.hour}`);

    if (isRecurring) {
      await db
        .insert(practiceSlots)
        .values({
          playerId: player.id,
          day: cell.day,
          hour: cell.hour,
          status: "available",
        })
        .onConflictDoUpdate({
          target: [
            practiceSlots.playerId,
            practiceSlots.day,
            practiceSlots.hour,
          ],
          set: { status: "available" },
        });
    } else {
      await db
        .delete(practiceSlots)
        .where(
          and(
            eq(practiceSlots.playerId, player.id),
            eq(practiceSlots.day, cell.day),
            eq(practiceSlots.hour, cell.hour),
          ),
        );
    }
  }

  revalidateCalendars();
}

/** Block full days (all hours 9–23). */
export async function blockPracticeDays(days: string[]) {
  const uniqueDays = [...new Set(days.map((d) => dateSchema.parse(d)))];
  if (uniqueDays.length === 0) return;

  await blockPracticeCells(
    uniqueDays.flatMap((day) =>
      PRACTICE_HOURS.map((hour) => ({ day, hour })),
    ),
  );
}

/** Clear one-off blocks and override recurring for the given days (day becomes open). */
export async function clearPracticeDays(days: string[]) {
  const player = await requireAuthedPlayer();
  const uniqueDays = [...new Set(days.map((d) => dateSchema.parse(d)))];
  if (uniqueDays.length === 0) return;

  const recurringSet = await loadRecurringSet(player.id);

  await db
    .delete(practiceSlots)
    .where(
      and(
        eq(practiceSlots.playerId, player.id),
        inArray(practiceSlots.day, uniqueDays),
      ),
    );

  const overrides: { playerId: string; day: string; hour: number; status: "available" }[] =
    [];
  for (const day of uniqueDays) {
    const weekday = mondayBasedWeekday(day);
    for (const hour of PRACTICE_HOURS) {
      if (recurringSet.has(`${weekday}:${hour}`)) {
        overrides.push({
          playerId: player.id,
          day,
          hour,
          status: "available",
        });
      }
    }
  }

  if (overrides.length > 0) {
    await db.insert(practiceSlots).values(overrides);
  }

  revalidateCalendars();
}

export async function getPracticeSlotsForRange(
  playerId: string,
  startDay: string,
  endDay: string,
) {
  return db
    .select()
    .from(practiceSlots)
    .where(
      and(
        eq(practiceSlots.playerId, playerId),
        gte(practiceSlots.day, startDay),
        lte(practiceSlots.day, endDay),
      ),
    );
}
