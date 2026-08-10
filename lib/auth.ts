import { cookies } from "next/headers";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { players, type Player, type PlayerRole } from "@/db/schema";
import {
  COOKIE_MAX_AGE,
  PLAYER_ID_COOKIE,
  TEAM_ADMIN_COOKIE,
  TEAM_AUTH_COOKIE,
} from "@/lib/auth-shared";

export {
  COOKIE_MAX_AGE,
  PLAYER_ID_COOKIE,
  TEAM_ADMIN_COOKIE,
  TEAM_AUTH_COOKIE,
  getAccessCode,
} from "@/lib/auth-shared";

export async function hasTeamAuth(): Promise<boolean> {
  const jar = await cookies();
  return jar.get(TEAM_AUTH_COOKIE)?.value === "1";
}

export async function hasAdminAuth(): Promise<boolean> {
  const jar = await cookies();
  return jar.get(TEAM_ADMIN_COOKIE)?.value === "1";
}

export async function getPlayerId(): Promise<string | null> {
  const jar = await cookies();
  return jar.get(PLAYER_ID_COOKIE)?.value ?? null;
}

export async function getCurrentPlayer(): Promise<Player | null> {
  const playerId = await getPlayerId();
  if (!playerId) return null;

  const [player] = await db
    .select()
    .from(players)
    .where(eq(players.id, playerId))
    .limit(1);

  if (!player || !player.active) return null;
  return player;
}

/** Case-insensitive exact match on active roster name. */
export async function findActivePlayerByName(
  rawName: string,
): Promise<Player | null> {
  const name = rawName.trim();
  if (!name) return null;

  const [player] = await db
    .select()
    .from(players)
    .where(
      and(
        eq(players.active, true),
        sql`lower(${players.name}) = ${name.toLowerCase()}`,
      ),
    )
    .limit(1);

  return player ?? null;
}

export async function setTeamAuthCookie(): Promise<void> {
  const jar = await cookies();
  jar.set({
    name: TEAM_AUTH_COOKIE,
    value: "1",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  });
}

export async function setPlayerIdCookie(playerId: string): Promise<void> {
  const jar = await cookies();
  jar.set({
    name: PLAYER_ID_COOKIE,
    value: playerId,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  });
}

export async function canAccessCaptain(): Promise<boolean> {
  if (await hasAdminAuth()) return true;
  const player = await getCurrentPlayer();
  return player?.role === "captain";
}

export function canSeeLeague(role: PlayerRole): boolean {
  return role === "core" || role === "captain";
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}
