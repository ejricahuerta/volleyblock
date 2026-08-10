"use client";

import { useMemo, useState, useTransition } from "react";
import {
  clearRecurringBlocks,
  saveRecurringBlocks,
} from "@/app/actions/recurring";
import { ActionSheet } from "@/components/mobile/action-sheet";
import { useToast } from "@/components/toast";
import { PRACTICE_HOURS, formatHourRange } from "@/lib/calendar";
import {
  WEEKDAY_LABELS,
  recurringToCells,
  type RecurringMap,
} from "@/lib/recurring";

type RecurringBlocksSheetProps = {
  open: boolean;
  initial: RecurringMap;
  onClose: () => void;
  onSaved: (next: RecurringMap) => void;
};

type PresetId = "workday" | "evenings";

const WORKDAYS = [0, 1, 2, 3, 4] as const;
const WORKDAY_HOURS = [9, 10, 11, 12, 13, 14, 15, 16] as const;
const EVENING_HOURS = [17, 18, 19, 20, 21] as const;

const PRESETS: {
  id: PresetId;
  label: string;
  weekdays: readonly number[];
  hours: readonly number[];
}[] = [
  {
    id: "workday",
    label: "Weekdays 9–5",
    weekdays: WORKDAYS,
    hours: WORKDAY_HOURS,
  },
  {
    id: "evenings",
    label: "Weekday evenings",
    weekdays: WORKDAYS,
    hours: EVENING_HOURS,
  },
];

function cloneMap(map: RecurringMap): RecurringMap {
  const out: RecurringMap = {};
  for (const [key, hours] of Object.entries(map)) {
    if (hours.length > 0) out[Number(key)] = [...hours].sort((a, b) => a - b);
  }
  return out;
}

function hoursForDay(map: RecurringMap, weekday: number): Set<number> {
  return new Set(map[weekday] ?? []);
}

function setDayHours(
  map: RecurringMap,
  weekday: number,
  hours: Set<number>,
): RecurringMap {
  const next = cloneMap(map);
  if (hours.size === 0) delete next[weekday];
  else next[weekday] = [...hours].sort((a, b) => a - b);
  return next;
}

/** Preset is on when every target day includes every preset hour (extra custom hours OK). */
function presetActive(map: RecurringMap, preset: (typeof PRESETS)[number]): boolean {
  return preset.weekdays.every((day) => {
    const hours = hoursForDay(map, day);
    return preset.hours.every((hour) => hours.has(hour));
  });
}

function addPreset(map: RecurringMap, preset: (typeof PRESETS)[number]): RecurringMap {
  let next = cloneMap(map);
  for (const day of preset.weekdays) {
    const hours = hoursForDay(next, day);
    for (const hour of preset.hours) hours.add(hour);
    next = setDayHours(next, day, hours);
  }
  return next;
}

/** Remove only this preset’s hours; leave other custom hours on those days. */
function removePreset(
  map: RecurringMap,
  preset: (typeof PRESETS)[number],
): RecurringMap {
  let next = cloneMap(map);
  for (const day of preset.weekdays) {
    const hours = hoursForDay(next, day);
    for (const hour of preset.hours) hours.delete(hour);
    next = setDayHours(next, day, hours);
  }
  return next;
}

function countSlots(map: RecurringMap): number {
  return Object.values(map).reduce((sum, hours) => sum + hours.length, 0);
}

export function RecurringBlocksSheet({
  open,
  initial,
  onClose,
  onSaved,
}: RecurringBlocksSheetProps) {
  const { toast } = useToast();
  const [map, setMap] = useState<RecurringMap>(() => cloneMap(initial));
  const [editDay, setEditDay] = useState(0);
  const [pending, startTransition] = useTransition();
  const seedKey = `${open}:${JSON.stringify(initial)}`;
  const [appliedSeedKey, setAppliedSeedKey] = useState(seedKey);

  if (open && seedKey !== appliedSeedKey) {
    setAppliedSeedKey(seedKey);
    setMap(cloneMap(initial));
    const firstWithBlocks = WEEKDAY_LABELS.findIndex(
      (_, weekday) => (initial[weekday] ?? []).length > 0,
    );
    setEditDay(firstWithBlocks >= 0 ? firstWithBlocks : 0);
  }

  const editHours = useMemo(() => hoursForDay(map, editDay), [map, editDay]);
  const previewCount = useMemo(() => countSlots(map), [map]);

  const activePresets = useMemo(() => {
    const on = new Set<PresetId>();
    for (const preset of PRESETS) {
      if (presetActive(map, preset)) on.add(preset.id);
    }
    return on;
  }, [map]);

  function togglePreset(id: PresetId) {
    const preset = PRESETS.find((item) => item.id === id);
    if (!preset) return;
    setMap((prev) =>
      presetActive(prev, preset)
        ? removePreset(prev, preset)
        : addPreset(prev, preset),
    );
  }

  function toggleHour(hour: number) {
    setMap((prev) => {
      const hours = hoursForDay(prev, editDay);
      if (hours.has(hour)) hours.delete(hour);
      else hours.add(hour);
      return setDayHours(prev, editDay, hours);
    });
  }

  function save() {
    if (previewCount === 0) {
      clearAll();
      return;
    }
    const next = cloneMap(map);
    startTransition(async () => {
      try {
        await saveRecurringBlocks(recurringToCells(next));
        onSaved(next);
        onClose();
        toast("Saved — recurring availability");
      } catch {
        toast("Couldn’t save — try again", "error");
      }
    });
  }

  function clearAll() {
    startTransition(async () => {
      try {
        await clearRecurringBlocks();
        setMap({});
        onSaved({});
        onClose();
        toast("Saved — recurring cleared");
      } catch {
        toast("Couldn’t save — try again", "error");
      }
    });
  }

  return (
    <ActionSheet
      open={open}
      onClose={onClose}
      eyebrow="Defaults"
      title="Recurring availability"
      hint="Defaults for every week. Set custom hours per day, then stack Weekdays 9–5 / evenings on top — presets won’t wipe your custom slots."
      footer={
        <>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={pending}
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={pending}
            onClick={save}
          >
            {pending ? "Saving…" : "Save →"}
          </button>
        </>
      }
    >
      <p className="eyebrow" style={{ marginBottom: 8 }}>
        Stack on top
      </p>
      <div className="preset-row" role="group" aria-label="Availability presets">
        {PRESETS.map((item) => {
          const on = activePresets.has(item.id);
          return (
            <button
              key={item.id}
              type="button"
              className={`btn btn-sm ${on ? "btn-primary" : "btn-secondary"}`}
              aria-pressed={on}
              disabled={pending}
              onClick={() => togglePreset(item.id)}
            >
              {item.label}
            </button>
          );
        })}
        <button
          type="button"
          className="btn btn-sm btn-ghost"
          disabled={pending || previewCount === 0}
          onClick={clearAll}
        >
          Clear
        </button>
      </div>

      <p className="eyebrow" style={{ margin: "16px 0 8px" }}>
        Custom by day
      </p>
      <div className="recurring-days" role="tablist" aria-label="Weekday">
        {WEEKDAY_LABELS.map((label, weekday) => {
          const hasBlocks = (map[weekday] ?? []).length > 0;
          const selected = editDay === weekday;
          return (
            <button
              key={label}
              type="button"
              role="tab"
              aria-selected={selected}
              className={[
                "recurring-days__btn",
                selected ? "is-on" : "",
                hasBlocks && !selected ? "has-blocks" : "",
              ]
                .filter(Boolean)
                .join(" ")}
              onClick={() => setEditDay(weekday)}
            >
              {label}
            </button>
          );
        })}
      </div>

      <p className="eyebrow" style={{ margin: "18px 0 8px" }}>
        {WEEKDAY_LABELS[editDay]} hours
      </p>
      <div className="slot-grid">
        {PRACTICE_HOURS.map((hour) => (
          <button
            key={hour}
            type="button"
            className={`slot-chip${editHours.has(hour) ? " is-blocked" : ""}`}
            onClick={() => toggleHour(hour)}
          >
            {formatHourRange(hour)}
          </button>
        ))}
      </div>

      <p className="action-sheet__hint" style={{ marginTop: 8 }}>
        {previewCount === 0
          ? "Nothing selected — save clears weekly defaults."
          : `${previewCount} weekly slot${previewCount === 1 ? "" : "s"} unavailable by default.`}
      </p>
    </ActionSheet>
  );
}
