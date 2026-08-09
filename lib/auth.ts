import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { players, type Player, type PlayerRole } from "@/db/schema";

export const TEAM_AUTH_COOKIE = "team_auth";
export const TEAM_ADMIN_COOKIE = "team_admin";
export const PLAYER_ID_COOKIE = "player_id";

export const COOKIE_MAX_AGE = 60 * 60 * 24 * 90;

export function getAccessCode(): string {
  return process.env.TEAM_ACCESS_CODE?.trim() || "1inch";
}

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
