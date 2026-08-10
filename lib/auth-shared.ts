/** Cookie + access-code helpers safe for Edge proxy (no DB imports). */

export const TEAM_AUTH_COOKIE = "team_auth";
export const TEAM_ADMIN_COOKIE = "team_admin";
export const PLAYER_ID_COOKIE = "player_id";

export const COOKIE_MAX_AGE = 60 * 60 * 24 * 90;

export function getAccessCode(): string {
  return process.env.TEAM_ACCESS_CODE?.trim() || "1inch";
}
