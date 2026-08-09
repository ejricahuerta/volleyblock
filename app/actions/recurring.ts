"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { recurringBlocks } from "@/db/schema";
import { PRACTICE_HOURS } from "@/lib/calendar";
import { getCurrentPlayer, hasTeamAuth } from "@/lib/auth";

const cellSchema = z.object({
  weekday: z.number().int().min(0).max(6),
  hour: z.number().int().min(9).max(23),
});

async function requireAuthedPlayer() {
  if (!(await hasTeamAuth())) throw new Error("Unauthorized");
  const player = await getCurrentPlayer();
  if (!player) throw new Error("Select a player first.");
  return player;
}

/** Replace all recurring default blocks for the current player. */
export async function saveRecurringBlocks(
  cells: { weekday: number; hour: number }[],
) {
  const player = await requireAuthedPlayer();
  const parsed = cells
    .map((cell) => cellSchema.parse(cell))
    .filter((cell) => PRACTICE_HOURS.includes(cell.hour));

  const unique = new Map<string, { weekday: number; hour: number }>();
  for (const cell of parsed) {
    unique.set(`${cell.weekday}:${cell.hour}`, cell);
  }

  await db
    .delete(recurringBlocks)
    .where(eq(recurringBlocks.playerId, player.id));

  const values = [...unique.values()].map((cell) => ({
    playerId: player.id,
    weekday: cell.weekday,
    hour: cell.hour,
  }));

  if (values.length > 0) {
    await db.insert(recurringBlocks).values(values);
  }

  revalidatePath("/me");
  revalidatePath("/");
  revalidatePath("/captain/practice");
}

export async function clearRecurringBlocks() {
  const player = await requireAuthedPlayer();
  await db
    .delete(recurringBlocks)
    .where(eq(recurringBlocks.playerId, player.id));
  revalidatePath("/me");
  revalidatePath("/");
  revalidatePath("/captain/practice");
}
