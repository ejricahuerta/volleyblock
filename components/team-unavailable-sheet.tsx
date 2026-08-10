"use client";

import { ActionSheet } from "@/components/mobile/action-sheet";
import {
  formatDisplayDay,
  formatHourRange,
  weekdayShort,
} from "@/lib/calendar";
import type { UnavailablePlayer } from "@/lib/team-availability";

export type TeamUnavailableFocus =
  | { mode: "day"; day: string }
  | { mode: "hour"; day: string; hour: number };

type TeamUnavailableSheetProps = {
  open: boolean;
  onClose: () => void;
  focus: TeamUnavailableFocus | null;
  players: UnavailablePlayer[];
  isLeagueDay: boolean;
  onUpdateAvailability: () => void;
};

export function TeamUnavailableSheet({
  open,
  onClose,
  focus,
  players,
  isLeagueDay,
  onUpdateAvailability,
}: TeamUnavailableSheetProps) {
  if (!focus) return null;

  const title =
    focus.mode === "day"
      ? formatDisplayDay(focus.day)
      : `${weekdayShort(focus.day)} ${formatHourRange(focus.hour)}`;

  const hint = isLeagueDay
    ? "League night. Practice is locked for everyone."
    : focus.mode === "day"
      ? "Players unavailable for at least one hour."
      : "Players unavailable this hour.";

  return (
    <ActionSheet
      open={open}
      onClose={onClose}
      eyebrow="Who's out"
      title={title}
      hint={hint}
      footer={
        <button
          type="button"
          className="btn btn-primary"
          onClick={onUpdateAvailability}
        >
          Update availability →
        </button>
      }
    >
      {isLeagueDay ? (
        <p className="sheet-empty">League night. No practice hours.</p>
      ) : players.length === 0 ? (
        <p className="sheet-empty">Everyone free</p>
      ) : (
        <ul className="unavailable-list">
          {players.map((player) => (
            <li key={player.id} className="unavailable-list__item">
              <span>{player.name}</span>
              {focus.mode === "day" ? (
                <span className="unavailable-list__meta">
                  {player.blockedHours}h out
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </ActionSheet>
  );
}
