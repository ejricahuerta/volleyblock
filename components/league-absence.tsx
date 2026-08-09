"use client";

import { useOptimistic, useTransition } from "react";
import { setLeagueOut } from "@/app/actions/availability";
import { formatDisplayDate } from "@/lib/league";

export type LeagueRow = {
  eventId: string;
  eventDate: string;
  isOut: boolean;
};

type LeagueAbsenceProps = {
  rows: LeagueRow[];
};

export function LeagueAbsence({ rows }: LeagueAbsenceProps) {
  const [optimisticRows, setOptimisticRows] = useOptimistic(rows);
  const [, startTransition] = useTransition();

  function toggle(eventId: string, isOut: boolean) {
    startTransition(async () => {
      setOptimisticRows((current) =>
        current.map((row) =>
          row.eventId === eventId ? { ...row, isOut } : row,
        ),
      );
      await setLeagueOut(eventId, isOut);
    });
  }

  if (optimisticRows.length === 0) {
    return (
      <div className="empty-state">
        League Fridays are not generated yet. Ask the captain to run the
        schedule generator →
      </div>
    );
  }

  return (
    <div className="list">
      {optimisticRows.map((row, index) => (
        <div
          key={row.eventId}
          className={`list-row list-row--static${row.isOut ? " list-row--warn" : ""}`}
        >
          <div className="list-row__meta">
            <span className="list-row__title">
              Week {index + 1} · {formatDisplayDate(row.eventDate)}
            </span>
            <span className="list-row__sub">
              {row.isOut ? "marked out" : "attending (default)"}
            </span>
          </div>
          <button
            type="button"
            className={`toggle-btn${row.isOut ? " is-out" : ""}`}
            onClick={() => toggle(row.eventId, !row.isOut)}
          >
            {row.isOut ? "Clear out" : "✗ Out"}
          </button>
        </div>
      ))}
    </div>
  );
}
