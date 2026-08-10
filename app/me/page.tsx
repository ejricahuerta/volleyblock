import { identifyPlayerByName } from "@/app/actions/auth";
import { and, asc, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { LeagueAbsence } from "@/components/league-absence";
import { PlayerShell } from "@/components/player-shell";
import { PracticeCalendar } from "@/components/practice-calendar";
import { db } from "@/db";
import { availability, events } from "@/db/schema";
import {
  addDays,
  startOfWeekMonday,
  todayIso,
} from "@/lib/calendar";
import { loadPlayerEffectiveSlots } from "@/lib/load-effective-slots";
import { loadLeagueDaysForWeek } from "@/lib/load-league-week";
import {
  canAccessCaptain,
  canSeeLeague,
  getCurrentPlayer,
  hasTeamAuth,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

type MePageProps = {
  searchParams: Promise<{
    tab?: string;
    week?: string;
    day?: string;
    name?: string;
  }>;
};

export default async function MePage({ searchParams }: MePageProps) {
  if (!(await hasTeamAuth())) {
    redirect("/unauthorized");
  }

  const params = await searchParams;
  if (params.name?.trim()) {
    const current = await getCurrentPlayer();
    if (!current) {
      await identifyPlayerByName(params.name);
    }
  }

  const player = await getCurrentPlayer();
  if (!player) {
    redirect((await canAccessCaptain()) ? "/who" : "/unauthorized");
  }
  const leagueAllowed = canSeeLeague(player.role);
  const tab =
    params.tab === "league" && leagueAllowed ? "league" : "practice";
  const showCaptain = await canAccessCaptain();

  const weekStart = startOfWeekMonday(
    params.week && /^\d{4}-\d{2}-\d{2}$/.test(params.week)
      ? params.week
      : todayIso(),
  );
  const weekEnd = addDays(weekStart, 6);
  const initialDay =
    params.day && /^\d{4}-\d{2}-\d{2}$/.test(params.day) ? params.day : undefined;

  const { slots: initialSlots, recurring } = await loadPlayerEffectiveSlots(
    player.id,
    weekStart,
    weekEnd,
  );

  const leagueByDay = leagueAllowed
    ? await loadLeagueDaysForWeek(weekStart, { playerId: player.id })
    : {};

  let leagueRows: { eventId: string; eventDate: string; isOut: boolean }[] =
    [];

  if (leagueAllowed) {
    const leagueEvents = await db
      .select()
      .from(events)
      .where(eq(events.eventType, "league"))
      .orderBy(asc(events.eventDate));

    const outs = await db
      .select()
      .from(availability)
      .where(
        and(
          eq(availability.playerId, player.id),
          eq(availability.status, "out"),
        ),
      );

    const outSet = new Set(outs.map((row) => row.eventId));
    leagueRows = leagueEvents.map((event) => ({
      eventId: event.id,
      eventDate: event.eventDate,
      isOut: outSet.has(event.id),
    }));
  }

  return (
    <main className="shell page-enter">
      <PlayerShell player={player} showCaptain={showCaptain} showBottomNav>
        {tab === "practice" ? (
          <>
            <section className="page-header page-header--compact">
              <p className="eyebrow">Mine</p>
              <h1>
                My <span className="accent-italic">hours</span>
              </h1>
              <p>
                Tap a day or time to update availability. You can select
                multiple days and hours.
              </p>
            </section>
            <PracticeCalendar
              initialWeekStart={weekStart}
              initialSlots={initialSlots}
              initialRecurring={recurring}
              leagueByDay={leagueByDay}
              canEditLeague={leagueAllowed}
              initialDay={initialDay}
            />
          </>
        ) : (
          <>
            <section className="page-header page-header--compact">
              <p className="eyebrow">League</p>
              <h1>
                Friday <span className="accent-italic">nights</span>
              </h1>
              <p>Mark when you&apos;re out for league.</p>
            </section>
            <LeagueAbsence rows={leagueRows} />
          </>
        )}
      </PlayerShell>
    </main>
  );
}
