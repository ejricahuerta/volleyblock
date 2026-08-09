"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { availability, events, players } from "@/db/schema";
import {
  canAccessCaptain,
  canSeeLeague,
  getCurrentPlayer,
  hasTeamAuth,
} from "@/lib/auth";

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

export async function setPracticeStatus(
  eventId: string,
  status: "available" | "blocked" | "pending",
) {
  const player = await requireAuthedPlayer();

  const [event] = await db
    .select()
    .from(events)
    .where(and(eq(events.id, eventId), eq(events.eventType, "practice")))
    .limit(1);

  if (!event) {
    throw new Error("Practice date not found.");
  }

  if (status === "pending") {
    await db
      .delete(availability)
      .where(
        and(
          eq(availability.playerId, player.id),
          eq(availability.eventId, eventId),
        ),
      );
  } else {
    await db
      .insert(availability)
      .values({
        playerId: player.id,
        eventId,
        status,
      })
      .onConflictDoUpdate({
        target: [availability.playerId, availability.eventId],
        set: { status },
      });
  }

  revalidatePath("/me");
  revalidatePath("/captain/practice");
}

export async function setLeagueOut(eventId: string, isOut: boolean) {
  const player = await requireAuthedPlayer();

  if (!canSeeLeague(player.role)) {
    throw new Error("League tracking is for core players only.");
  }

  const [event] = await db
    .select()
    .from(events)
    .where(and(eq(events.id, eventId), eq(events.eventType, "league")))
    .limit(1);

  if (!event) {
    throw new Error("League date not found.");
  }

  if (isOut) {
    await db
      .insert(availability)
      .values({
        playerId: player.id,
        eventId,
        status: "out",
      })
      .onConflictDoUpdate({
        target: [availability.playerId, availability.eventId],
        set: { status: "out" },
      });
  } else {
    await db
      .delete(availability)
      .where(
        and(
          eq(availability.playerId, player.id),
          eq(availability.eventId, eventId),
        ),
      );
  }

  revalidatePath("/me");
  revalidatePath("/captain");
}

export async function setSubIn(
  eventId: string,
  subPlayerId: string | null,
) {
  if (!(await canAccessCaptain())) {
    throw new Error("Captain access required.");
  }

  const [event] = await db
    .select()
    .from(events)
    .where(and(eq(events.id, eventId), eq(events.eventType, "league")))
    .limit(1);

  if (!event) {
    throw new Error("League date not found.");
  }

  const subs = await db
    .select()
    .from(players)
    .where(and(eq(players.role, "sub"), eq(players.active, true)));

  const subIds = new Set(subs.map((s) => s.id));

  for (const sub of subs) {
    await db
      .delete(availability)
      .where(
        and(
          eq(availability.playerId, sub.id),
          eq(availability.eventId, eventId),
        ),
      );
  }

  if (subPlayerId) {
    if (!subIds.has(subPlayerId)) {
      throw new Error("Invalid sub player.");
    }
    await db.insert(availability).values({
      playerId: subPlayerId,
      eventId,
      status: "in",
    });
  }

  revalidatePath("/captain");
}
