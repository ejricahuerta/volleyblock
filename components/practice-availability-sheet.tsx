"use client";

import { useMemo, useState } from "react";
import { ActionSheet } from "@/components/mobile/action-sheet";
import {
  PRACTICE_HOURS,
  dayNumber,
  formatHourRange,
  weekdayShort,
} from "@/lib/calendar";

export type PracticeEditSeed = {
  days: string[];
  hours: number[];
};

type PracticeAvailabilitySheetProps = {
  open: boolean;
  onClose: () => void;
  weekDays: string[];
  leagueDaySet: Set<string>;
  seed: PracticeEditSeed;
  pending?: boolean;
  onCommit: (
    cells: { day: string; hour: number }[],
    mode: "block" | "unblock",
  ) => void;
};

function toggleInSet<T>(set: Set<T>, value: T): Set<T> {
  const next = new Set(set);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  return next;
}

export function PracticeAvailabilitySheet({
  open,
  onClose,
  weekDays,
  leagueDaySet,
  seed,
  pending = false,
  onCommit,
}: PracticeAvailabilitySheetProps) {
  const [selectedDays, setSelectedDays] = useState<Set<string>>(
    () => new Set(seed.days.filter((day) => !leagueDaySet.has(day))),
  );
  const [selectedHours, setSelectedHours] = useState<Set<number>>(
    () => new Set(seed.hours),
  );
  const seedKey = `${open}:${seed.days.join(",")}:${seed.hours.join(",")}`;
  const [appliedSeedKey, setAppliedSeedKey] = useState(seedKey);

  if (open && seedKey !== appliedSeedKey) {
    setAppliedSeedKey(seedKey);
    setSelectedDays(new Set(seed.days.filter((day) => !leagueDaySet.has(day))));
    setSelectedHours(new Set(seed.hours));
  }

  const editableDays = useMemo(
    () => weekDays.filter((day) => !leagueDaySet.has(day)),
    [weekDays, leagueDaySet],
  );

  const cells = useMemo(() => {
    const out: { day: string; hour: number }[] = [];
    for (const day of selectedDays) {
      if (leagueDaySet.has(day)) continue;
      for (const hour of selectedHours) {
        out.push({ day, hour });
      }
    }
    return out;
  }, [selectedDays, selectedHours, leagueDaySet]);

  const slotCount = cells.length;
  const canSave = slotCount > 0 && !pending;

  return (
    <ActionSheet
      open={open}
      onClose={onClose}
      eyebrow="Update"
      title="Availability"
      hint="Select days and hours, then mark unavailable or available."
      footer={
        <>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={!canSave}
            onClick={() => onCommit(cells, "unblock")}
          >
            Mark available
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!canSave}
            onClick={() => onCommit(cells, "block")}
          >
            {pending ? "Saving…" : "Mark unavailable"}
          </button>
        </>
      }
    >
      <p className="eyebrow" style={{ marginBottom: 8 }}>
        Days
      </p>
      <div className="recurring-days" role="group" aria-label="Days">
        {weekDays.map((day) => {
          const league = leagueDaySet.has(day);
          const on = selectedDays.has(day);
          return (
            <button
              key={day}
              type="button"
              disabled={league || pending}
              aria-pressed={on}
              className={[
                "recurring-days__btn",
                on ? "is-on" : "",
                league ? "is-league" : "",
              ]
                .filter(Boolean)
                .join(" ")}
              onClick={() => setSelectedDays((prev) => toggleInSet(prev, day))}
              title={league ? "League night" : undefined}
            >
              <span className="sheet-day-chip__wd">{weekdayShort(day)}</span>
              <span className="sheet-day-chip__num">{dayNumber(day)}</span>
            </button>
          );
        })}
      </div>

      <div className="sheet-helpers">
        <button
          type="button"
          className="btn btn-sm btn-ghost"
          disabled={pending || editableDays.length === 0}
          onClick={() => setSelectedDays(new Set(editableDays))}
        >
          All days
        </button>
        <button
          type="button"
          className="btn btn-sm btn-ghost"
          disabled={pending || selectedDays.size === 0}
          onClick={() => setSelectedDays(new Set())}
        >
          Clear days
        </button>
      </div>

      <p className="eyebrow" style={{ margin: "16px 0 8px" }}>
        Hours
      </p>
      <div className="slot-grid">
        {PRACTICE_HOURS.map((hour) => {
          const on = selectedHours.has(hour);
          return (
            <button
              key={hour}
              type="button"
              disabled={pending}
              className={`slot-chip${on ? " is-blocked" : ""}`}
              aria-pressed={on}
              onClick={() =>
                setSelectedHours((prev) => toggleInSet(prev, hour))
              }
            >
              {formatHourRange(hour)}
            </button>
          );
        })}
      </div>

      <div className="sheet-helpers">
        <button
          type="button"
          className="btn btn-sm btn-ghost"
          disabled={pending}
          onClick={() => setSelectedHours(new Set(PRACTICE_HOURS))}
        >
          Select all hours
        </button>
        <button
          type="button"
          className="btn btn-sm btn-ghost"
          disabled={pending || selectedHours.size === 0}
          onClick={() => setSelectedHours(new Set())}
        >
          Clear hours
        </button>
      </div>

      <p className="action-sheet__hint" style={{ marginTop: 8 }}>
        {slotCount === 0
          ? "Select at least one day and one hour."
          : `${slotCount} slot${slotCount === 1 ? "" : "s"} selected`}
      </p>
    </ActionSheet>
  );
}
