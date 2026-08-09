"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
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
};

function cellKey(cell: Cell): string {
  return `${cell.day}:${cell.hour}`;
}

function hoursInRange(a: number, b: number): number[] {
  const min = Math.min(a, b);
  const max = Math.max(a, b);
  return PRACTICE_HOURS.filter((hour) => hour >= min && hour <= max);
}

function cellsInRect(a: Cell, b: Cell, days: string[]): Cell[] {
  const dayA = days.indexOf(a.day);
  const dayB = days.indexOf(b.day);
  if (dayA < 0 || dayB < 0) return [];

  const minDay = Math.min(dayA, dayB);
  const maxDay = Math.max(dayA, dayB);
  const minHour = Math.min(a.hour, b.hour);
  const maxHour = Math.max(a.hour, b.hour);

  const out: Cell[] = [];
  for (let d = minDay; d <= maxDay; d++) {
    for (let hour = minHour; hour <= maxHour; hour++) {
      out.push({ day: days[d], hour });
    }
  }
  return out;
}

function pickDefaultDay(days: string[]): string {
  const today = todayIso();
  return days.includes(today) ? today : days[0];
}

export function PracticeCalendar({
  initialWeekStart,
  initialSlots,
  initialRecurring = {},
  leagueByDay: initialLeague = {},
  canEditLeague = false,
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
  const [activeDay, setActiveDay] = useState(() =>
    pickDefaultDay(weekDates(initialWeekStart)),
  );
  const activeLeague = leagueByDay[activeDay];
  const isLeagueDay = useCallback(
    (day: string) => leagueDays.has(day) || Boolean(leagueByDay[day]),
    [leagueDays, leagueByDay],
  );
  const recurringWeek = useMemo(
    () => expandRecurringToWeek(weekStart, recurring),
    [weekStart, recurring],
  );

  const [dragAnchor, setDragAnchor] = useState<Cell | null>(null);
  const [dragCurrent, setDragCurrent] = useState<Cell | null>(null);
  const [dragging, setDragging] = useState(false);
  const dragMode = useRef<"block" | "unblock">("block");
  const pendingWrites = useRef(0);

  useEffect(() => {
    setWeekStart(initialWeekStart);
    setSyncedWeek(initialWeekStart);
  }, [initialWeekStart]);

  useEffect(() => {
    if (pendingWrites.current > 0) return;
    setSlots(initialSlots);
  }, [initialSlots]);

  useEffect(() => {
    setRecurring(initialRecurring);
  }, [initialRecurring]);

  useEffect(() => {
    setLeagueByDay(initialLeague);
  }, [initialLeague]);

  useEffect(() => {
    setActiveDay((current) =>
      days.includes(current) ? current : pickDefaultDay(days),
    );
  }, [days]);

  const dragKeys = useMemo(() => {
    if (!dragAnchor || !dragCurrent) return new Set<string>();
    return new Set(
      cellsInRect(dragAnchor, dragCurrent, days).map((cell) => cellKey(cell)),
    );
  }, [dragAnchor, dragCurrent, days]);

  const mobileDragHours = useMemo(() => {
    if (!dragAnchor || !dragCurrent) return new Set<number>();
    if (dragAnchor.day !== activeDay) return new Set<number>();
    return new Set(hoursInRange(dragAnchor.hour, dragCurrent.hour));
  }, [dragAnchor, dragCurrent, activeDay]);

  const isBlocked = useCallback(
    (day: string, hour: number) => (slots[day] ?? []).includes(hour),
    [slots],
  );

  const goWeek = useCallback(
    (delta: number) => {
      const next = addDays(weekStart, delta * 7);
      setWeekStart(next);
      startWeekTransition(() => {
        router.push(`/me?tab=practice&week=${next}`);
      });
    },
    [router, weekStart],
  );

  function jumpToday() {
    const monday = startOfWeekMonday(todayIso());
    setWeekStart(monday);
    startWeekTransition(() => {
      router.push(`/me?tab=practice&week=${monday}`);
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
      return applyLeagueDayBlocks(next, leagueDays);
    });
  }

  function commitCells(cells: Cell[], mode: "block" | "unblock") {
    const editable = cells.filter((cell) => !isLeagueDay(cell.day));
    if (editable.length === 0) return;

    applyCellsLocally(editable, mode);
    pendingWrites.current += 1;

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
      } catch {
        toast("Couldn’t save — try again", "error");
      } finally {
        pendingWrites.current = Math.max(0, pendingWrites.current - 1);
      }
    });
  }

  function endPointer(shouldCommit: boolean) {
    if (!dragAnchor) {
      setDragging(false);
      setDragCurrent(null);
      return;
    }

    const end = dragCurrent ?? dragAnchor;
    const cells = cellsInRect(dragAnchor, end, days).filter(
      (cell) => !isLeagueDay(cell.day),
    );
    const mode = dragMode.current;

    setDragging(false);
    setDragAnchor(null);
    setDragCurrent(null);

    if (shouldCommit && cells.length > 0) {
      commitCells(cells, mode);
    }
  }

  function onPointerDown(cell: Cell, event: React.PointerEvent) {
    if (event.button !== 0) return;
    if (isLeagueDay(cell.day)) return;
    event.preventDefault();
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    dragMode.current = isBlocked(cell.day, cell.hour) ? "unblock" : "block";
    setDragging(true);
    setDragAnchor(cell);
    setDragCurrent(cell);
  }

  function onPointerEnter(cell: Cell) {
    if (!dragging || !dragAnchor) return;
    if (isLeagueDay(cell.day)) return;
    setDragCurrent(cell);
  }

  function clearWeekBlocks() {
    const editableDays = days.filter((day) => !isLeagueDay(day));
    setSlots((prev) => {
      const next = { ...prev };
      for (const day of editableDays) delete next[day];
      return applyLeagueDayBlocks(next, leagueDays);
    });
    pendingWrites.current += 1;
    startTransition(async () => {
      try {
        await clearPracticeDays(editableDays);
        toast("Saved — week cleared");
      } catch {
        toast("Couldn’t save — try again", "error");
      } finally {
        pendingWrites.current = Math.max(0, pendingWrites.current - 1);
      }
    });
  }

  function clearActiveDay() {
    if (isLeagueDay(activeDay)) return;
    setSlots((prev) => {
      const next = { ...prev };
      delete next[activeDay];
      return applyLeagueDayBlocks(next, leagueDays);
    });
    pendingWrites.current += 1;
    startTransition(async () => {
      try {
        await clearPracticeDays([activeDay]);
        toast("Saved — day cleared");
      } catch {
        toast("Couldn’t save — try again", "error");
      } finally {
        pendingWrites.current = Math.max(0, pendingWrites.current - 1);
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
            onClick={() => setShowWorkHours(true)}
            disabled={weekLoading}
          >
            Recurring availability →
          </button>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={() => setShowMore(true)}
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
                onClick={() => setActiveDay(day)}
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
                  League night — practice locked.
                </p>
              ) : null}

              <div
                className={[
                  "cal-hours",
                  isLeagueDay(activeDay) ? "cal-hours--locked" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onPointerUp={() => endPointer(true)}
                onPointerCancel={() => endPointer(false)}
              >
                {PRACTICE_HOURS.map((hour) => {
                  const cell = { day: activeDay, hour };
                  const leagueLocked = isLeagueDay(activeDay);
                  const blocked = isBlocked(activeDay, hour) || leagueLocked;
                  const inDrag = !leagueLocked && mobileDragHours.has(hour);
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
                        inDrag ? "is-drag" : "",
                        fromWork && blocked ? "is-work" : "",
                        leagueLocked ? "is-league-lock" : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      onPointerDown={(event) => onPointerDown(cell, event)}
                      onPointerEnter={() => onPointerEnter(cell)}
                    >
                      <span className="cal-hours__label">
                        {formatHourRange(hour)}
                      </span>
                      <span className="cal-hours__state">
                        {leagueLocked
                          ? "League"
                          : blocked || inDrag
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
              <div
                className="cal-week"
                onPointerUp={() => endPointer(true)}
                onPointerCancel={() => endPointer(false)}
              >
                <div className="cal-week__corner" aria-hidden />
                {days.map((day) => (
                  <button
                    key={`h-${day}`}
                    type="button"
                    className={[
                      "cal-week__dayhead",
                      day === todayIso() ? "is-today" : "",
                      leagueByDay[day] ? "is-league" : "",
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
                    const cell = { day, hour };
                    const leagueLocked = isLeagueDay(day);
                    const blocked = isBlocked(day, hour) || leagueLocked;
                    const inDrag = !leagueLocked && dragKeys.has(cellKey(cell));
                    return (
                      <button
                        key={cellKey(cell)}
                        type="button"
                        disabled={leagueLocked}
                        className={[
                          "cal-week__cell",
                          blocked ? "is-blocked" : "",
                          inDrag ? "is-drag" : "",
                          leagueLocked ? "is-league-lock" : "",
                        ]
                          .filter(Boolean)
                          .join(" ")}
                        aria-label={`${weekdayShort(day)} ${formatHourLabel(hour)} ${leagueLocked ? "league" : blocked ? "blocked" : "open"}`}
                        onPointerDown={(event) => onPointerDown(cell, event)}
                        onPointerEnter={() => onPointerEnter(cell)}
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
