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
  TeamUnavailableSheet,
  type TeamUnavailableFocus,
} from "@/components/team-unavailable-sheet";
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
  unavailableForHour,
  type PlayerAvailability,
  type TeamMergeMap,
} from "@/lib/team-availability";

type TeamCalendarProps = {
  initialWeekStart: string;
  rosterSize: number;
  merge: TeamMergeMap;
  playerAvailability: PlayerAvailability[];
  leagueByDay: Record<string, LeagueDayInfo>;
};

function pickDefaultDay(days: string[]): string {
  const today = todayIso();
  return days.includes(today) ? today : days[0];
}

function formatOutLabel(
  blocked: number,
  total: number,
  isLeague = false,
): string {
  if (isLeague) return "League";
  if (blocked === 0) return "";
  return `${blocked}/${total}`;
}

function formatHourNames(
  players: PlayerAvailability[],
  day: string,
  hour: number,
  isLeague: boolean,
): string {
  if (isLeague) return "League";
  const out = unavailableForHour(players, day, hour);
  if (out.length === 0) return "";
  return out.map((player) => player.name).join(", ");
}

export function TeamCalendar({
  initialWeekStart,
  rosterSize,
  merge: initialMerge,
  playerAvailability: initialPlayers,
  leagueByDay: initialLeague,
}: TeamCalendarProps) {
  const router = useRouter();
  const [weekStart, setWeekStart] = useState(initialWeekStart);
  const [merge, setMerge] = useState(initialMerge);
  const [players, setPlayers] = useState(initialPlayers);
  const [leagueByDay, setLeagueByDay] = useState(initialLeague);
  const [weekPending, startWeekTransition] = useTransition();
  const [syncedWeek, setSyncedWeek] = useState(initialWeekStart);
  const [sheetFocus, setSheetFocus] = useState<TeamUnavailableFocus | null>(
    null,
  );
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
    setPlayers(initialPlayers);
    setLeagueByDay(initialLeague);
    setSheetFocus(null);
  }, [initialWeekStart, initialMerge, initialPlayers, initialLeague]);

  useEffect(() => {
    setActiveDay((current) =>
      days.includes(current) ? current : pickDefaultDay(days),
    );
  }, [days]);

  const goWeek = useCallback(
    (delta: number) => {
      const next = addDays(weekStart, delta * 7);
      setWeekStart(next);
      setSheetFocus(null);
      startWeekTransition(() => {
        router.push(`/?week=${next}`);
      });
    },
    [router, weekStart],
  );

  function jumpToday() {
    const monday = startOfWeekMonday(todayIso());
    setWeekStart(monday);
    setSheetFocus(null);
    startWeekTransition(() => {
      router.push(`/?week=${monday}`);
    });
  }

  function openHourSheet(day: string, hour: number) {
    setActiveDay(day);
    setSheetFocus({ mode: "hour", day, hour });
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
  const sheetPlayers = useMemo(() => {
    if (!sheetFocus || sheetFocus.mode !== "hour") return [];
    return unavailableForHour(players, sheetFocus.day, sheetFocus.hour);
  }, [players, sheetFocus]);
  const sheetIsLeague = sheetFocus
    ? Boolean(leagueByDay[sheetFocus.day])
    : false;
  const playerNames = players.map((p) => p.name);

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
            const selected = day === activeDay;
            const league = weekLoading ? null : leagueByDay[day];
            const heat = weekLoading
              ? "green"
              : league
                ? "league"
                : mergeHeat(score.worstBlocked, score.total || rosterSize);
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
              <div className="cal-hours cal-hours--team">
                {PRACTICE_HOURS.map((hour) => {
                  const data = cell(activeDay, hour);
                  const isLeague = Boolean(activeLeague);
                  const heat = isLeague
                    ? "league"
                    : mergeHeat(data.blocked, data.total);
                  return (
                    <button
                      key={hour}
                      type="button"
                      className={[
                        "cal-hours__row",
                        `heat-${heat}`,
                        isLeague ? "is-league-day" : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      onClick={() => openHourSheet(activeDay, hour)}
                    >
                      <span className="cal-hours__label">
                        {formatHourRange(hour)}
                      </span>
                      <span className="cal-hours__state">
                        {formatHourNames(players, activeDay, hour, isLeague)}
                      </span>
                    </button>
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
                    const isLeague = Boolean(leagueByDay[day]);
                    const heat = isLeague
                      ? "league"
                      : mergeHeat(data.blocked, data.total);
                    const label = formatHourNames(
                      players,
                      day,
                      hour,
                      isLeague,
                    );
                    return (
                      <button
                        key={`${day}:${hour}`}
                        type="button"
                        className={[
                          "cal-week__cell",
                          "cal-week__cell--team",
                          `heat-${heat}`,
                          isLeague ? "is-league-day" : "",
                        ]
                          .filter(Boolean)
                          .join(" ")}
                        title={
                          label
                            ? `${weekdayShort(day)} ${formatHourLabel(hour)} · ${label}`
                            : `${weekdayShort(day)} ${formatHourLabel(hour)} · open`
                        }
                        onClick={() => openHourSheet(day, hour)}
                      >
                        <span>{label}</span>
                      </button>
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
        <span className="heat-swatch heat-green" /> Open
        <span className="heat-swatch heat-yellow" /> Partial
        <span className="heat-swatch heat-orange" /> Half out
        <span className="heat-swatch heat-red" /> All out
        <span className="heat-swatch heat-league" /> League
      </div>

      <TeamUnavailableSheet
        open={Boolean(sheetFocus)}
        onClose={() => setSheetFocus(null)}
        focus={sheetFocus}
        players={sheetPlayers}
        isLeagueDay={sheetIsLeague}
        onUpdateAvailability={() => {
          const day = sheetFocus?.day ?? activeDay;
          setSheetFocus(null);
          router.push(`/me?tab=practice&week=${weekStart}&day=${day}`);
        }}
      />
    </div>
  );
}
