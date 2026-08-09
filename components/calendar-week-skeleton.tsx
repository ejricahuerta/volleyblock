import { PRACTICE_HOURS } from "@/lib/calendar";

type CalendarWeekSkeletonProps = {
  /** Show 7-column week grid skeleton (desktop). */
  showDesktopGrid?: boolean;
  days?: string[];
};

export function CalendarHoursSkeleton() {
  return (
    <div className="cal-hours cal-hours--skeleton" aria-hidden>
      {PRACTICE_HOURS.map((hour) => (
        <div key={hour} className="cal-hours__row cal-skel-row">
          <span className="skel skel--label" />
          <span className="skel skel--state" />
        </div>
      ))}
    </div>
  );
}

export function CalendarWeekGridSkeleton({
  days = ["1", "2", "3", "4", "5", "6", "7"],
}: {
  days?: string[];
}) {
  return (
    <div className="cal-week cal-week--skeleton" aria-hidden>
      <div className="cal-week__corner" />
      {days.map((day) => (
        <div key={`h-${day}`} className="cal-week__dayhead">
          <span className="skel skel--wd" />
          <span className="skel skel--num" />
        </div>
      ))}
      {PRACTICE_HOURS.flatMap((hour) => [
        <div key={`t-${hour}`} className="cal-week__time">
          <span className="skel skel--time" />
        </div>,
        ...days.map((day) => (
          <div
            key={`${day}:${hour}`}
            className="cal-week__cell cal-week__cell--team"
          >
            <span className="skel skel--cell" />
          </div>
        )),
      ])}
    </div>
  );
}

export function CalendarWeekSkeleton({
  showDesktopGrid = false,
  days,
}: CalendarWeekSkeletonProps) {
  return (
    <>
      <div className="cal-mobile">
        <div className="cal-daypanel">
          <div className="cal-daypanel__head">
            <span className="skel skel--title" />
          </div>
          <CalendarHoursSkeleton />
        </div>
      </div>
      {showDesktopGrid ? (
        <div className="cal-desktop">
          <div className="cal-scroll">
            <CalendarWeekGridSkeleton days={days} />
          </div>
        </div>
      ) : null}
    </>
  );
}
