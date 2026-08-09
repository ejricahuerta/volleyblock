import { Suspense } from "react";
import type { Player } from "@/db/schema";
import { MobileTopBar } from "@/components/mobile/mobile-top-bar";
import { PlayerBottomNav } from "@/components/mobile/player-bottom-nav";
import { canSeeLeague } from "@/lib/auth";

type PlayerShellProps = {
  player?: Player | null;
  showCaptain?: boolean;
  /** Show bottom nav (requires signed-in player). */
  showBottomNav?: boolean;
  children: React.ReactNode;
};

export function PlayerShell({
  player = null,
  showCaptain = false,
  showBottomNav = false,
  children,
}: PlayerShellProps) {
  const league =
    showBottomNav && player ? canSeeLeague(player.role) : false;

  return (
    <div
      className={[
        "player-shell",
        showBottomNav ? "player-shell--nav" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <MobileTopBar player={player} showCaptain={showCaptain} />
      {showBottomNav && player ? (
        <Suspense fallback={null}>
          <PlayerBottomNav showLeague={league} />
        </Suspense>
      ) : null}
      <div className="player-shell__content">{children}</div>
    </div>
  );
}
