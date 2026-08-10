import Link from "next/link";
import { logout } from "@/app/actions/auth";
import type { Player } from "@/db/schema";

type AppHeaderProps = {
  player?: Player | null;
  showCaptain?: boolean;
};

export function AppHeader({ player, showCaptain }: AppHeaderProps) {
  return (
    <header className="site-top">
      <Link href="/" className="brand-mark">
        1 Inch <span>Vert</span>
      </Link>
      <nav className="nav-links">
        {player ? (
          <>
            <span className="eyebrow">{player.name}</span>
            <Link href="/me" className="btn btn-sm btn-secondary">
              My calendar
            </Link>
            {showCaptain ? (
              <Link href="/captain" className="btn btn-sm btn-secondary">
                Captain →
              </Link>
            ) : null}
            {showCaptain ? (
              <Link href="/who" className="btn btn-sm btn-ghost">
                Switch
              </Link>
            ) : null}
            <form action={logout}>
              <button type="submit" className="btn btn-sm btn-ghost">
                Log out
              </button>
            </form>
          </>
        ) : (
          <>
            <Link href="/unauthorized" className="btn btn-sm btn-secondary">
              Sign in →
            </Link>
            <form action={logout}>
              <button type="submit" className="btn btn-sm btn-ghost">
                Log out
              </button>
            </form>
          </>
        )}
      </nav>
    </header>
  );
}
