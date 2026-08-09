import { and, asc, eq, gte, inArray, lte } from "drizzle-orm";
import { db } from "@/db";
import { availability, events, players } from "@/db/schema";
import { weekDates } from "@/lib/calendar";
import {
  seasonLeagueDaysInWeek,
  type LeagueDayInfo,
} from "@/lib/league";

export async function loadLeagueDaysForWeek(
  weekStart: string,
  options?: { playerId?: string },
): Promise<Record<string, LeagueDayInfo>> {
  const days = weekDates(weekStart);
  const weekEnd = days[6];
  const seasonDays = seasonLeagueDaysInWeek(days);

  const leagueEvents = await db
    .select()
    .from(events)
    .where(
      and(
        eq(events.eventType, "league"),
        gte(events.eventDate, days[0]),
        lte(events.eventDate, weekEnd),
      ),
    )
    .orderBy(asc(events.eventDate));

  const byDate = new Map(leagueEvents.map((event) => [event.eventDate, event]));
  const result: Record<string, LeagueDayInfo> = {};

  for (const day of seasonDays) {
    const event = byDate.get(day);
    result[day] = {
      eventId: event?.id ?? null,
      eventDate: day,
    };
  }

  // Also include DB league dates outside season helper (if any)
  for (const event of leagueEvents) {
    if (!result[event.eventDate]) {
      result[event.eventDate] = {
        eventId: event.id,
        eventDate: event.eventDate,
      };
    } else {
      result[event.eventDate].eventId = event.id;
    }
  }

  const eventIds = leagueEvents.map((event) => event.id);
  if (eventIds.length === 0) return result;

  if (options?.playerId) {
    const outs = await db
      .select()
      .from(availability)
      .where(
        and(
          eq(availability.playerId, options.playerId),
          eq(availability.status, "out"),
          inArray(availability.eventId, eventIds),
        ),
      );
    const outSet = new Set(outs.map((row) => row.eventId));
    for (const event of leagueEvents) {
      if (result[event.eventDate]) {
        result[event.eventDate].isOut = outSet.has(event.id);
      }
    }
    return result;
  }

  const cores = await db
    .select()
    .from(players)
    .where(
      and(
        eq(players.active, true),
        inArray(players.role, ["core", "captain"]),
      ),
    );

  const coreIds = new Set(cores.map((p) => p.id));
  const nameById = new Map(cores.map((p) => [p.id, p.name]));

  const outs = await db
    .select()
    .from(availability)
    .where(
      and(
        eq(availability.status, "out"),
        inArray(availability.eventId, eventIds),
      ),
    );

  for (const event of leagueEvents) {
    const eventOuts = outs.filter(
      (row) => row.eventId === event.id && coreIds.has(row.playerId),
    );
    result[event.eventDate] = {
      ...result[event.eventDate],
      eventId: event.id,
      eventDate: event.eventDate,
      outCount: eventOuts.length,
      outNames: eventOuts
        .map((row) => nameById.get(row.playerId))
        .filter((name): name is string => Boolean(name)),
    };
  }

  return result;
}
