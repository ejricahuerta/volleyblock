"use server";

import { redirect } from "next/navigation";
import {
  PLAYER_ID_COOKIE,
  TEAM_ADMIN_COOKIE,
  TEAM_AUTH_COOKIE,
  canAccessCaptain,
  findActivePlayerByName,
  getAccessCode,
  hasTeamAuth,
  setPlayerIdCookie,
  setTeamAuthCookie,
} from "@/lib/auth";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { players } from "@/db/schema";

export type SignInState = {
  name?: string;
  nameError?: string;
  codeError?: string;
  error?: string;
};

export async function signInWithNameAndCode(
  _prev: SignInState,
  formData: FormData,
): Promise<SignInState> {
  const name = String(formData.get("name") ?? "");
  const code = String(formData.get("code") ?? "");
  const trimmedName = name.trim();
  const trimmedCode = code.trim();

  const state: SignInState = { name: trimmedName };

  if (!trimmedName) {
    state.nameError = "Enter your name.";
  }
  if (!trimmedCode) {
    state.codeError = "Enter the team code.";
  }
  if (state.nameError || state.codeError) {
    return state;
  }

  if (trimmedCode !== getAccessCode()) {
    return { ...state, codeError: "Wrong team code." };
  }

  const player = await findActivePlayerByName(trimmedName);
  if (!player) {
    return { ...state, nameError: "Name not on roster." };
  }

  await setTeamAuthCookie();
  await setPlayerIdCookie(player.id);
  redirect("/me");
}

/**
 * After proxy mints team_auth from ?code=, resolve ?name= to player_id.
 * On failure redirects to /unauthorized with name + error query.
 * On success redirects to /me.
 */
export async function identifyPlayerByName(rawName: string): Promise<void> {
  if (!(await hasTeamAuth())) {
    redirect("/unauthorized");
  }

  const name = rawName.trim();
  if (!name) {
    redirect("/");
  }

  const player = await findActivePlayerByName(name);
  if (!player) {
    redirect(
      `/unauthorized?name=${encodeURIComponent(name)}&error=roster`,
    );
  }

  await setPlayerIdCookie(player.id);
  redirect("/me");
}

export async function selectPlayer(playerId: string, formData?: FormData) {
  void formData;
  if (!(await hasTeamAuth())) {
    redirect("/unauthorized");
  }
  if (!(await canAccessCaptain())) {
    redirect("/me");
  }

  const [player] = await db
    .select()
    .from(players)
    .where(eq(players.id, playerId))
    .limit(1);

  if (!player || !player.active) {
    throw new Error("Player not found.");
  }

  await setPlayerIdCookie(player.id);
  redirect("/me");
}

export async function clearPlayer() {
  if (!(await canAccessCaptain())) {
    redirect("/me");
  }
  const jar = await cookies();
  jar.delete(PLAYER_ID_COOKIE);
  redirect("/who");
}

/** Clear team + player cookies and return to the login form. */
export async function logout() {
  const jar = await cookies();
  jar.delete(TEAM_AUTH_COOKIE);
  jar.delete(TEAM_ADMIN_COOKIE);
  jar.delete(PLAYER_ID_COOKIE);
  redirect("/unauthorized");
}
