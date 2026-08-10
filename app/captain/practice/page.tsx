import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { players } from "@/db/schema";
import {
  PRACTICE_HOURS,
  addDays,
  dayBlockState,
  formatWeekRange,
  startOfWeekMonday,
  todayIso,
  weekDates,
  weekdayShort,
} from "@/lib/calendar";
import { loadRosterEffectiveSlotMaps } from "@/lib/load-effective-slots";
import { MIN_ROSTER } from "@/lib/league";

export const dynamic = "force-dynamic";

type CaptainPracticePageProps = {
  searchParams: Promise<{ week?: string }>;
};

export default async function CaptainPracticePage({
  searchParams,
}: CaptainPracticePageProps) {
  const params = await searchParams;
  const weekStart = startOfWeekMonday(
    params.week && /^\d{4}-\d{2}-\d{2}$/.test(params.week)
      ? params.week
      : todayIso(),
  );
  const weekEnd = addDays(weekStart, 6);
  const days = weekDates(weekStart);
  const prevWeek = addDays(weekStart, -7);
  const nextWeek = addDays(weekStart, 7);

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

  const blockedByPlayerDay = new Map<string, number[]>();
  roster.forEach((player, index) => {
    const slots = effectiveMaps[index] ?? {};
    for (const day of days) {
      const hours = slots[day] ?? [];
      if (hours.length > 0) {
        blockedByPlayerDay.set(`${player.id}:${day}`, hours);
      }
    }
  });

  const totals = days.map((day) => {
    const available = roster.filter((player) => {
      const blocked = blockedByPlayerDay.get(`${player.id}:${day}`) ?? [];
      return dayBlockState(blocked) !== "blocked";
    }).length;
    return {
      day,
      available,
      optimal: available >= MIN_ROSTER,
    };
  });

  return (
    <>
      <section className="page-header">
        <p className="eyebrow">Captain · Practice</p>
        <h1>
          Weekly <span className="accent-italic">heatmap</span>
        </h1>
        <p>
          Players update availability on Mine — tap a day or time and select
          multiple hours if needed. Green totals = enough bodies (≥ {MIN_ROSTER}
          ).
        </p>
      </section>

      <div className="cal__toolbar" style={{ marginBottom: 16 }}>
        <Link
          href={`/captain/practice?week=${prevWeek}`}
          className="btn btn-sm btn-secondary"
        >
          ← Prev
        </Link>
        <div className="cal__title">
          <p className="eyebrow">Week of</p>
          <strong>{formatWeekRange(weekStart)}</strong>
        </div>
        <Link
          href={`/captain/practice?week=${nextWeek}`}
          className="btn btn-sm btn-secondary"
        >
          Next →
        </Link>
      </div>

      <div className="card">
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Player</th>
                {days.map((day) => (
                  <th key={day}>
                    {weekdayShort(day)} {day.slice(8)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {roster.map((player) => (
                <tr key={player.id}>
                  <td>{player.name}</td>
                  {days.map((day) => {
                    const blocked =
                      blockedByPlayerDay.get(`${player.id}:${day}`) ?? [];
                    const state = dayBlockState(blocked);
                    const className =
                      state === "blocked"
                        ? "cell-dot--blocked"
                        : state === "partial"
                          ? "cell-dot--pending"
                          : "cell-dot--available";
                    const title =
                      state === "blocked"
                        ? "Fully unavailable"
                        : state === "partial"
                          ? `Unavailable ${blocked.length}/${PRACTICE_HOURS.length}h`
                          : "Open";
                    return (
                      <td key={day}>
                        <span className={`cell-dot ${className}`} title={title} />
                      </td>
                    );
                  })}
                </tr>
              ))}
              <tr>
                <td>
                  <strong>Open / partial</strong>
                </td>
                {totals.map((total) => (
                  <td
                    key={total.day}
                    className="mono"
                    style={
                      total.optimal
                        ? { background: "var(--green-50)", fontWeight: 600 }
                        : undefined
                    }
                  >
                    {total.available}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
