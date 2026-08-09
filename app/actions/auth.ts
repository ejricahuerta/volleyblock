"use server";

import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { players } from "@/db/schema";
import {
  COOKIE_MAX_AGE,
  PLAYER_ID_COOKIE,
  hasTeamAuth,
} from "@/lib/auth";

export async function selectPlayer(playerId: string, formData?: FormData) {
  void formData;
  if (!(await hasTeamAuth())) {
    redirect("/unauthorized");
  }

  const [player] = await db
    .select()
    .from(players)
    .where(eq(players.id, playerId))
    .limit(1);

  if (!player || !player.active) {
    throw new Error("Player not found.");
  }

  const jar = await cookies();
  jar.set({
    name: PLAYER_ID_COOKIE,
    value: player.id,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  });

  redirect("/me");
}

export async function clearPlayer() {
  const jar = await cookies();
  jar.delete(PLAYER_ID_COOKIE);
  redirect("/");
}
