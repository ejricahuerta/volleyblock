"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { logout } from "@/app/actions/auth";
import type { Player } from "@/db/schema";

type MobileTopBarProps = {
  player?: Player | null;
  showCaptain?: boolean;
};

export function MobileTopBar({
  player,
  showCaptain = false,
}: MobileTopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function onPointer(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    window.addEventListener("mousedown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const firstName = player?.name.split(" ")[0] ?? null;

  return (
    <header className="top-bar">
      <Link href="/" className="brand-mark top-bar__brand">
        1 Inch <span>Vert</span>
      </Link>

      <div className="top-bar__actions" ref={menuRef}>
        {player ? (
          <Link href="/me" className="top-bar__chip" title={player.name}>
            {firstName}
          </Link>
        ) : (
          <Link
            href="/unauthorized"
            className="top-bar__chip top-bar__chip--muted"
          >
            You
          </Link>
        )}

        <button
          type="button"
          className="top-bar__more"
          aria-label="More"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          ···
        </button>

        {menuOpen ? (
          <div className="top-bar__menu" role="menu">
            {showCaptain ? (
              <Link
                href="/who"
                className="top-bar__menu-item"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
              >
                Switch player
              </Link>
            ) : null}
            {showCaptain ? (
              <Link
                href="/captain"
                className="top-bar__menu-item"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
              >
                Captain
              </Link>
            ) : null}
            <Link
              href="/"
              className="top-bar__menu-item"
              role="menuitem"
              onClick={() => setMenuOpen(false)}
            >
              Team calendar
            </Link>
            <form action={logout}>
              <button
                type="submit"
                className="top-bar__menu-item"
                role="menuitem"
              >
                Log out
              </button>
            </form>
          </div>
        ) : null}
      </div>
    </header>
  );
}
