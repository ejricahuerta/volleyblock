"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useTransition,
} from "react";
import { useRouter } from "next/navigation";
import { CalendarWeekSkeleton } from "@/components/calendar-week-skeleton";
import { LeagueDayBanner } from "@/components/league-day-banner";
import {
  PRACTICE_HOURS,
  addDays,
  dayNumber,
  formatDisplayDay,
  formatHourLabel,
  formatHourRange,
  formatWeekRange,
  startOfWeekMonday,
  todayIso,
  weekDates,
  weekdayShort,
} from "@/lib/calendar";
import type { LeagueDayInfo } from "@/lib/league";
import {
  dayOpenScore,
  mergeHeat,
  type TeamMergeMap,
} from "@/lib/team-availability";

type TeamCalendarProps = {
  initialWeekStart: string;
  rosterSize: number;
  merge: TeamMergeMap;
  playerNames: string[];
  leagueByDay: Record<string, LeagueDayInfo>;
};

function pickDefaultDay(days: string[]): string {
  const today = todayIso();
  return days.includes(today) ? today : days[0];
}

function formatOutLabel(blocked: number, total: number): string {
  if (blocked === 0) return "available";
  return `${blocked}/${total}`;
}

export function TeamCalendar({
  initialWeekStart,
  rosterSize,
  merge: initialMerge,
  playerNames,
  leagueByDay: initialLeague,
}: TeamCalendarProps) {
  const router = useRouter();
  const [weekStart, setWeekStart] = useState(initialWeekStart);
  const [merge, setMerge] = useState(initialMerge);
  const [leagueByDay, setLeagueByDay] = useState(initialLeague);
  const [weekPending, startWeekTransition] = useTransition();
  const [syncedWeek, setSyncedWeek] = useState(initialWeekStart);
  const weekLoading =
    weekPending || weekStart !== syncedWeek || weekStart !== initialWeekStart;
  const days = useMemo(() => weekDates(weekStart), [weekStart]);
  const [activeDay, setActiveDay] = useState(() =>
    pickDefaultDay(weekDates(initialWeekStart)),
  );

  useEffect(() => {
    setWeekStart(initialWeekStart);
    setSyncedWeek(initialWeekStart);
    setMerge(initialMerge);
    setLeagueByDay(initialLeague);
  }, [initialWeekStart, initialMerge, initialLeague]);

  useEffect(() => {
    setActiveDay((current) =>
      days.includes(current) ? current : pickDefaultDay(days),
    );
  }, [days]);

  const goWeek = useCallback(
    (delta: number) => {
      const next = addDays(weekStart, delta * 7);
      setWeekStart(next);
      startWeekTransition(() => {
        router.push(`/?week=${next}`);
      });
    },
    [router, weekStart],
  );

  function jumpToday() {
    const monday = startOfWeekMonday(todayIso());
    setWeekStart(monday);
    startWeekTransition(() => {
      router.push(`/?week=${monday}`);
    });
  }

  const cell = (day: string, hour: number) =>
    merge[`${day}:${hour}`] ?? {
      day,
      hour,
      total: rosterSize,
      blocked: 0,
      available: rosterSize,
    };

  const activeLeague = leagueByDay[activeDay];

  return (
    <div
      className={["cal", "cal--app", weekLoading ? "cal--loading" : ""]
        .filter(Boolean)
        .join(" ")}
      aria-busy={weekLoading}
    >
      <div className="cal__sticky">
        <div className="cal__toolbar">
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            onClick={() => goWeek(-1)}
            aria-label="Previous week"
            disabled={weekLoading}
          >
            ←
          </button>
          <div className="cal__title">
            <strong>{formatWeekRange(weekStart)}</strong>
          </div>
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            onClick={() => goWeek(1)}
            aria-label="Next week"
            disabled={weekLoading}
          >
            →
          </button>
        </div>

        <div className="cal-days" role="tablist" aria-label="Days this week">
          {days.map((day) => {
            const score = dayOpenScore(merge, day);
            const heat = weekLoading
              ? "green"
              : mergeHeat(score.worstBlocked, score.total || rosterSize);
            const selected = day === activeDay;
            const league = weekLoading ? null : leagueByDay[day];
            return (
              <button
                key={day}
                type="button"
                role="tab"
                aria-selected={selected}
                disabled={weekLoading}
                className={[
                  "cal-days__btn",
                  selected ? "is-selected" : "",
                  day === todayIso() ? "is-today" : "",
                  league ? "is-league" : "",
                  `heat-${heat}`,
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => setActiveDay(day)}
              >
                <span className="cal-days__wd">{weekdayShort(day)}</span>
                <span className="cal-days__num">{dayNumber(day)}</span>
                {weekLoading ? (
                  <span className="skel skel--meta" aria-hidden />
                ) : league ? (
                  <span className="cal-days__league">League</span>
                ) : (
                  <span className="cal-days__meta">
                    {formatOutLabel(
                      score.worstBlocked,
                      score.total || rosterSize,
                    )}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {weekLoading ? (
        <p className="cal-roster-line">
          <span className="skel skel--title" />
        </p>
      ) : playerNames.length > 0 ? (
        <p className="cal-roster-line">{playerNames.join(" · ")}</p>
      ) : (
        <p className="cal-roster-line">No active players yet.</p>
      )}

      {weekLoading ? (
        <CalendarWeekSkeleton showDesktopGrid days={days} />
      ) : (
        <>
          <div className="cal-mobile">
            <div className="cal-daypanel">
              <div className="cal-daypanel__head">
                <h2>{formatDisplayDay(activeDay)}</h2>
                <button
                  type="button"
                  className="btn btn-sm btn-ghost"
                  onClick={jumpToday}
                >
                  Today
                </button>
              </div>
              {activeLeague ? <LeagueDayBanner info={activeLeague} /> : null}
              <div className="cal-hours cal-hours--readonly">
                {PRACTICE_HOURS.map((hour) => {
                  const data = cell(activeDay, hour);
                  const heat = mergeHeat(data.blocked, data.total);
                  return (
                    <div key={hour} className={`cal-hours__row heat-${heat}`}>
                      <span className="cal-hours__label">
                        {formatHourRange(hour)}
                      </span>
                      <span className="cal-hours__state">
                        {formatOutLabel(data.blocked, data.total)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="cal-desktop">
            <div className="cal-scroll">
              <div className="cal-week cal-week--team">
                <div className="cal-week__corner" aria-hidden />
                {days.map((day) => (
                  <button
                    key={`h-${day}`}
                    type="button"
                    className={[
                      "cal-week__dayhead",
                      day === todayIso() ? "is-today" : "",
                      leagueByDay[day] ? "is-league" : "",
                      day === activeDay ? "is-active-day" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    onClick={() => setActiveDay(day)}
                  >
                    <span>{weekdayShort(day)}</span>
                    <strong>{dayNumber(day)}</strong>
                  </button>
                ))}

                {PRACTICE_HOURS.flatMap((hour) => [
                  <div key={`t-${hour}`} className="cal-week__time">
                    {formatHourLabel(hour)}
                  </div>,
                  ...days.map((day) => {
                    const data = cell(day, hour);
                    const heat = mergeHeat(data.blocked, data.total);
                    return (
                      <div
                        key={`${day}:${hour}`}
                        className={`cal-week__cell cal-week__cell--team heat-${heat}`}
                        title={`${weekdayShort(day)} ${formatHourLabel(hour)} · ${data.blocked} unavailable / ${data.available} free`}
                      >
                        <span>{formatOutLabel(data.blocked, data.total)}</span>
                      </div>
                    );
                  }),
                ])}
              </div>
            </div>
            {activeLeague ? (
              <div className="league-banner-desktop">
                <LeagueDayBanner info={activeLeague} />
              </div>
            ) : null}
          </div>
        </>
      )}

      <div className="cal-legend cal-legend--compact">
        <span className="heat-swatch heat-green" /> available
        <span className="heat-swatch heat-yellow" /> 2/6
        <span className="heat-swatch heat-orange" /> 3/6
        <span className="heat-swatch heat-grey" /> all out
        <span className="chip chip--league">L</span> league
      </div>
    </div>
  );
}
