import { asc, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { PlayerShell } from "@/components/player-shell";
import { TeamCalendar } from "@/components/team-calendar";
import { db } from "@/db";
import { players } from "@/db/schema";
import {
  addDays,
  startOfWeekMonday,
  todayIso,
  weekDates,
} from "@/lib/calendar";
import { loadRosterEffectiveSlotMaps } from "@/lib/load-effective-slots";
import { loadLeagueDaysForWeek } from "@/lib/load-league-week";
import { buildTeamMerge } from "@/lib/team-availability";
import {
  canAccessCaptain,
  getCurrentPlayer,
  hasTeamAuth,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

type HomePageProps = {
  searchParams: Promise<{ week?: string }>;
};

export default async function HomePage({ searchParams }: HomePageProps) {
  if (!(await hasTeamAuth())) {
    redirect("/unauthorized");
  }

  const params = await searchParams;
  const player = await getCurrentPlayer();
  const showCaptain = await canAccessCaptain();

  const weekStart = startOfWeekMonday(
    params.week && /^\d{4}-\d{2}-\d{2}$/.test(params.week)
      ? params.week
      : todayIso(),
  );
  const weekEnd = addDays(weekStart, 6);
  const days = weekDates(weekStart);

  const roster = await db
    .select()
    .from(players)
    .where(eq(players.active, true))
    .orderBy(asc(players.name));

  const effectiveMaps = await loadRosterEffectiveSlotMaps(
    roster.map((row) => row.id),
    weekStart,
    weekEnd,
  );

  const merge = buildTeamMerge(roster.length, effectiveMaps, days);
  const leagueByDay = await loadLeagueDaysForWeek(weekStart);

  return (
    <main className="shell page-enter">
      <PlayerShell
        player={player}
        showCaptain={showCaptain}
        showBottomNav={Boolean(player)}
      >
        <section className="page-header page-header--compact">
          <p className="eyebrow">Team</p>
          <h1>
            Who&apos;s <span className="accent-italic">free</span>
          </h1>
          <p>Green open · yellow ≈2 out · orange ≈3 · grey all out.</p>
        </section>

        <TeamCalendar
          initialWeekStart={weekStart}
          rosterSize={roster.length}
          merge={merge}
          playerNames={roster.map((p) => p.name)}
          leagueByDay={leagueByDay}
        />
      </PlayerShell>
    </main>
  );
}
