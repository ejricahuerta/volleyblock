"use client";

import { useTransition } from "react";
import { setLeagueOut } from "@/app/actions/availability";
import type { LeagueDayInfo } from "@/lib/league";

type LeagueDayBannerProps = {
  info: LeagueDayInfo;
  /** Personal toggle when event exists */
  canToggle?: boolean;
  onToggled?: (isOut: boolean) => void;
};

export function LeagueDayBanner({
  info,
  canToggle,
  onToggled,
}: LeagueDayBannerProps) {
  const [pending, startTransition] = useTransition();
  const isOut = Boolean(info.isOut);

  return (
    <div className={`league-banner${isOut ? " is-out" : ""}`}>
      <div className="league-banner__text">
        <span className="chip chip--league">League</span>
        <div>
          <strong>League night</strong>
          {typeof info.outCount === "number" ? (
            <p>
              {info.outCount === 0
                ? "Full attendance · practice locked"
                : `${info.outCount} out · practice locked`}
            </p>
          ) : (
            <p>{isOut ? "You’re out" : "Attending"} · practice locked</p>
          )}
        </div>
      </div>
      {canToggle && info.eventId ? (
        <button
          type="button"
          className={`btn btn-sm ${isOut ? "btn-secondary" : "btn-primary"}`}
          disabled={pending}
          onClick={() => {
            const next = !isOut;
            startTransition(async () => {
              await setLeagueOut(info.eventId!, next);
              onToggled?.(next);
            });
          }}
        >
          {isOut ? "Clear out" : "✗ Out"}
        </button>
      ) : null}
    </div>
  );
}
