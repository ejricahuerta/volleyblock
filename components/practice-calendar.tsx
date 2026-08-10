"use client";

import {
  useCallback,
  useMemo,
  useState,
  useTransition,
} from "react";
import { useRouter } from "next/navigation";
import {
  blockPracticeCells,
  clearPracticeDays,
  unblockPracticeCells,
} from "@/app/actions/practice-calendar";
import { CalendarWeekSkeleton } from "@/components/calendar-week-skeleton";
import { LeagueDayBanner } from "@/components/league-day-banner";
import { ActionSheet } from "@/components/mobile/action-sheet";
import {
  PracticeAvailabilitySheet,
  type PracticeEditSeed,
} from "@/components/practice-availability-sheet";
import { RecurringBlocksSheet } from "@/components/recurring-blocks-sheet";
import { useToast } from "@/components/toast";
import {
  PRACTICE_HOURS,
  addDays,
  dayBlockState,
  dayNumber,
  formatDisplayDay,
  formatHourLabel,
  formatHourRange,
  formatWeekRange,
  startOfWeekMonday,
  todayIso,
  weekDates,
  weekdayShort,
  type DaySlotMap,
} from "@/lib/calendar";
import {
  seasonLeagueDaysInWeek,
  type LeagueDayInfo,
} from "@/lib/league";
import {
  applyLeagueDayBlocks,
  expandRecurringToWeek,
  type RecurringMap,
} from "@/lib/recurring";

type Cell = { day: string; hour: number };

type PracticeCalendarProps = {
  initialWeekStart: string;
  initialSlots: DaySlotMap;
  initialRecurring?: RecurringMap;
  leagueByDay?: Record<string, LeagueDayInfo>;
  canEditLeague?: boolean;
  initialDay?: string;
};

function cellKey(cell: Cell): string {
  return `${cell.day}:${cell.hour}`;
}

function pickDefaultDay(days: string[], preferred?: string): string {
  if (preferred && days.includes(preferred)) return preferred;
  const today = todayIso();
  return days.includes(today) ? today : days[0];
}

export function PracticeCalendar({
  initialWeekStart,
  initialSlots,
  initialRecurring = {},
  leagueByDay: initialLeague = {},
  canEditLeague = false,
  initialDay,
}: PracticeCalendarProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [weekStart, setWeekStart] = useState(initialWeekStart);
  const [slots, setSlots] = useState<DaySlotMap>(initialSlots);
  const [recurring, setRecurring] = useState<RecurringMap>(initialRecurring);
  const [leagueByDay, setLeagueByDay] =
    useState<Record<string, LeagueDayInfo>>(initialLeague);
  const [showWorkHours, setShowWorkHours] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [editSeed, setEditSeed] = useState<PracticeEditSeed | null>(null);
  const [editPending, setEditPending] = useState(false);
  const [weekPending, startWeekTransition] = useTransition();
  const [, startTransition] = useTransition();
  const [syncedWeek, setSyncedWeek] = useState(initialWeekStart);
  const weekLoading =
    weekPending || weekStart !== syncedWeek || weekStart !== initialWeekStart;

  const days = useMemo(() => weekDates(weekStart), [weekStart]);
  const leagueDays = useMemo(
    () => new Set(seasonLeagueDaysInWeek(days)),
    [days],
  );
  const leagueDaySet = useMemo(() => {
    const set = new Set(leagueDays);
    for (const day of Object.keys(leagueByDay)) set.add(day);
    return set;
  }, [leagueDays, leagueByDay]);
  const [activeDay, setActiveDay] = useState(() =>
    pickDefaultDay(weekDates(initialWeekStart), initialDay),
  );
  const activeLeague = leagueByDay[activeDay];
  const isLeagueDay = useCallback(
    (day: string) => leagueDaySet.has(day),
    [leagueDaySet],
  );
  const recurringWeek = useMemo(
    () => expandRecurringToWeek(weekStart, recurring),
    [weekStart, recurring],
  );
  const [pendingWrites, setPendingWrites] = useState(0);
  const [propsWeek, setPropsWeek] = useState(initialWeekStart);
  const [slotsProp, setSlotsProp] = useState(initialSlots);
  const [recurringProp, setRecurringProp] = useState(initialRecurring);
  const [leagueProp, setLeagueProp] = useState(initialLeague);
  const [dayProp, setDayProp] = useState(initialDay);

  if (initialWeekStart !== propsWeek) {
    setPropsWeek(initialWeekStart);
    setWeekStart(initialWeekStart);
    setSyncedWeek(initialWeekStart);
    setEditSeed(null);
    setShowWorkHours(false);
    setShowMore(false);
  }

  if (initialSlots !== slotsProp && pendingWrites === 0) {
    setSlotsProp(initialSlots);
    setSlots(initialSlots);
  }

  if (initialRecurring !== recurringProp) {
    setRecurringProp(initialRecurring);
    setRecurring(initialRecurring);
  }

  if (initialLeague !== leagueProp) {
    setLeagueProp(initialLeague);
    setLeagueByDay(initialLeague);
  }

  if (!days.includes(activeDay)) {
    setActiveDay(pickDefaultDay(days, initialDay));
  }

  if (initialDay !== dayProp) {
    setDayProp(initialDay);
    if (initialDay && days.includes(initialDay)) {
      setActiveDay(initialDay);
    }
  }

  const isBlocked = useCallback(
    (day: string, hour: number) => (slots[day] ?? []).includes(hour),
    [slots],
  );

  const goWeek = useCallback(
    (delta: number) => {
      const next = addDays(weekStart, delta * 7);
      setWeekStart(next);
      setEditSeed(null);
      setShowWorkHours(false);
      setShowMore(false);
      startWeekTransition(() => {
        router.push(`/me?tab=practice&week=${next}`);
      });
    },
    [router, weekStart],
  );

  function jumpToday() {
    const today = todayIso();
    const monday = startOfWeekMonday(today);
    setWeekStart(monday);
    setActiveDay(today);
    setEditSeed(null);
    setShowWorkHours(false);
    setShowMore(false);
    startWeekTransition(() => {
      router.push(`/me?tab=practice&week=${monday}&day=${today}`);
    });
  }

  function applyCellsLocally(cells: Cell[], mode: "block" | "unblock") {
    setSlots((prev) => {
      const next: DaySlotMap = { ...prev };
      for (const cell of cells) {
        if (isLeagueDay(cell.day)) continue;
        const hours = new Set(next[cell.day] ?? []);
        if (mode === "block") hours.add(cell.hour);
        else hours.delete(cell.hour);
        if (hours.size === 0) delete next[cell.day];
        else next[cell.day] = [...hours].sort((a, b) => a - b);
      }
      return applyLeagueDayBlocks(next, leagueDaySet);
    });
  }

  function commitCells(cells: Cell[], mode: "block" | "unblock") {
    const editable = cells.filter((cell) => !isLeagueDay(cell.day));
    if (editable.length === 0) return;

    applyCellsLocally(editable, mode);
    setPendingWrites((count) => count + 1);
    setEditPending(true);

    const n = editable.length;
    const savedMsg =
      mode === "block"
        ? n === 1
          ? "Saved — unavailable"
          : `Saved — ${n} hours unavailable`
        : n === 1
          ? "Saved — available"
          : `Saved — ${n} hours available`;

    startTransition(async () => {
      try {
        if (mode === "block") await blockPracticeCells(editable);
        else await unblockPracticeCells(editable);
        toast(savedMsg);
        setEditSeed(null);
      } catch {
        toast("Couldn’t save — try again", "error");
      } finally {
        setPendingWrites((count) => Math.max(0, count - 1));
        setEditPending(false);
      }
    });
  }

  function openDayEdit(day: string) {
    setActiveDay(day);
    if (isLeagueDay(day)) return;
    setShowWorkHours(false);
    setShowMore(false);
    setEditSeed({ days: [day], hours: [] });
  }

  function openHourEdit(day: string, hour: number) {
    setActiveDay(day);
    if (isLeagueDay(day)) return;
    setShowWorkHours(false);
    setShowMore(false);
    setEditSeed({ days: [day], hours: [hour] });
  }

  function clearWeekBlocks() {
    const editableDays = days.filter((day) => !isLeagueDay(day));
    setSlots((prev) => {
      const next = { ...prev };
      for (const day of editableDays) delete next[day];
      return applyLeagueDayBlocks(next, leagueDaySet);
    });
    setPendingWrites((count) => count + 1);
    startTransition(async () => {
      try {
        await clearPracticeDays(editableDays);
        toast("Saved — week cleared");
      } catch {
        toast("Couldn’t save — try again", "error");
      } finally {
        setPendingWrites((count) => Math.max(0, count - 1));
      }
    });
  }

  function clearActiveDay() {
    if (isLeagueDay(activeDay)) return;
    setSlots((prev) => {
      const next = { ...prev };
      delete next[activeDay];
      return applyLeagueDayBlocks(next, leagueDaySet);
    });
    setPendingWrites((count) => count + 1);
    startTransition(async () => {
      try {
        await clearPracticeDays([activeDay]);
        toast("Saved — day cleared");
      } catch {
        toast("Couldn’t save — try again", "error");
      } finally {
        setPendingWrites((count) => Math.max(0, count - 1));
      }
    });
  }

  return (
    <div
      className={["cal", "cal--app", weekLoading ? "cal--loading" : ""]
        .filter(Boolean)
        .join(" ")}
      aria-busy={weekLoading}
    >
      <div className="cal__sticky">
        <div className="cal__recurring-row">
          <button
            type="button"
            className="btn btn-secondary cal__recurring-btn"
            onClick={() => {
              setEditSeed(null);
              setShowMore(false);
              setShowWorkHours(true);
            }}
            disabled={weekLoading}
          >
            Recurring availability →
          </button>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={() => {
              setEditSeed(null);
              setShowWorkHours(false);
              setShowMore(true);
            }}
            disabled={weekLoading}
            aria-label="More calendar actions"
          >
            More
          </button>
        </div>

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
            const blocked = slots[day] ?? [];
            const state = weekLoading ? "open" : dayBlockState(blocked);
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
                  `is-${state}`,
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => openDayEdit(day)}
              >
                <span className="cal-days__wd">{weekdayShort(day)}</span>
                <span className="cal-days__num">{dayNumber(day)}</span>
                {weekLoading ? (
                  <span className="skel skel--dot" aria-hidden />
                ) : league ? (
                  <span className="cal-days__league">League</span>
                ) : (
                  <span className="cal-days__dot" aria-hidden />
                )}
              </button>
            );
          })}
        </div>
      </div>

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

              {activeLeague ? (
                <LeagueDayBanner
                  info={activeLeague}
                  canToggle={canEditLeague && Boolean(activeLeague.eventId)}
                  onToggled={(isOut) => {
                    setLeagueByDay((prev) => ({
                      ...prev,
                      [activeDay]: { ...prev[activeDay], isOut },
                    }));
                  }}
                />
              ) : isLeagueDay(activeDay) ? (
                <p className="cal-league-lock">
                  League night. Practice locked.
                </p>
              ) : null}

              <div
                className={[
                  "cal-hours",
                  isLeagueDay(activeDay) ? "cal-hours--locked" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                {PRACTICE_HOURS.map((hour) => {
                  const leagueLocked = isLeagueDay(activeDay);
                  const blocked = isBlocked(activeDay, hour) || leagueLocked;
                  const fromWork =
                    !leagueLocked &&
                    (recurringWeek[activeDay] ?? []).includes(hour);
                  return (
                    <button
                      key={hour}
                      type="button"
                      disabled={leagueLocked}
                      className={[
                        "cal-hours__row",
                        blocked ? "is-blocked" : "",
                        fromWork && blocked ? "is-work" : "",
                        leagueLocked ? "is-league-lock" : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      onClick={() => openHourEdit(activeDay, hour)}
                    >
                      <span className="cal-hours__label">
                        {formatHourRange(hour)}
                      </span>
                      <span className="cal-hours__state">
                        {leagueLocked
                          ? "League"
                          : blocked
                            ? fromWork
                              ? "Work default"
                              : "Unavailable"
                            : "Open"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="cal-desktop">
            <div className="cal-scroll">
              <div className="cal-week">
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
                    onClick={() => openDayEdit(day)}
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
                    const cell = { day, hour };
                    const leagueLocked = isLeagueDay(day);
                    const blocked = isBlocked(day, hour) || leagueLocked;
                    return (
                      <button
                        key={cellKey(cell)}
                        type="button"
                        disabled={leagueLocked}
                        className={[
                          "cal-week__cell",
                          blocked ? "is-blocked" : "",
                          leagueLocked ? "is-league-lock" : "",
                        ]
                          .filter(Boolean)
                          .join(" ")}
                        aria-label={`${weekdayShort(day)} ${formatHourLabel(hour)} ${leagueLocked ? "league" : blocked ? "unavailable" : "open"}`}
                        onClick={() => openHourEdit(day, hour)}
                      />
                    );
                  }),
                ])}
              </div>
            </div>
          </div>
        </>
      )}

      <ActionSheet
        open={showMore}
        onClose={() => setShowMore(false)}
        title="Calendar actions"
        eyebrow="More"
      >
        <div className="action-list">
          <button
            type="button"
            className="action-list__item"
            onClick={() => {
              setShowMore(false);
              jumpToday();
            }}
          >
            Jump to today
          </button>
          <button
            type="button"
            className="action-list__item"
            disabled={isLeagueDay(activeDay)}
            onClick={() => {
              setShowMore(false);
              clearActiveDay();
            }}
          >
            Clear this day
          </button>
          <button
            type="button"
            className="action-list__item action-list__item--warn"
            onClick={() => {
              setShowMore(false);
              clearWeekBlocks();
            }}
          >
            Clear week
          </button>
        </div>
      </ActionSheet>

      <PracticeAvailabilitySheet
        open={Boolean(editSeed)}
        onClose={() => setEditSeed(null)}
        weekDays={days}
        leagueDaySet={leagueDaySet}
        seed={editSeed ?? { days: [], hours: [] }}
        pending={editPending}
        onCommit={(cells, mode) => commitCells(cells, mode)}
      />

      <RecurringBlocksSheet
        open={showWorkHours}
        initial={recurring}
        onClose={() => setShowWorkHours(false)}
        onSaved={(next) => {
          setRecurring(next);
          router.refresh();
        }}
      />
    </div>
  );
}
