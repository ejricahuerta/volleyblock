"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { CalendarDays, Trophy, Users } from "lucide-react";

type PlayerBottomNavProps = {
  showLeague?: boolean;
};

export function PlayerBottomNav({ showLeague = false }: PlayerBottomNavProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tab = searchParams.get("tab");

  const isTeam = pathname === "/";
  const isMine = pathname === "/me" && tab !== "league";
  const isLeague = pathname === "/me" && tab === "league";

  return (
    <nav className="bottom-nav" aria-label="Player">
      <Link
        href="/"
        className={`bottom-nav__item${isTeam ? " is-active" : ""}`}
      >
        <Users className="bottom-nav__icon" aria-hidden strokeWidth={2.25} />
        <span className="bottom-nav__label">Team</span>
      </Link>
      <Link
        href="/me?tab=practice"
        className={`bottom-nav__item${isMine ? " is-active" : ""}`}
      >
        <CalendarDays
          className="bottom-nav__icon"
          aria-hidden
          strokeWidth={2.25}
        />
        <span className="bottom-nav__label">Mine</span>
      </Link>
      {showLeague ? (
        <Link
          href="/me?tab=league"
          className={`bottom-nav__item${isLeague ? " is-active" : ""}`}
        >
          <Trophy className="bottom-nav__icon" aria-hidden strokeWidth={2.25} />
          <span className="bottom-nav__label">League</span>
        </Link>
      ) : null}
    </nav>
  );
}
