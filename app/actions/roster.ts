"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { players } from "@/db/schema";
import { canAccessCaptain } from "@/lib/auth";

const rosterSchema = z.object({
  name: z.string().trim().min(1).max(100),
  role: z.enum(["core", "sub", "captain"]),
});

export async function addPlayer(formData: FormData) {
  if (!(await canAccessCaptain())) {
    throw new Error("Captain access required.");
  }

  const parsed = rosterSchema.parse({
    name: formData.get("name"),
    role: formData.get("role"),
  });

  await db.insert(players).values({
    name: parsed.name,
    role: parsed.role,
    active: true,
  });

  revalidatePath("/captain/roster");
  revalidatePath("/");
  revalidatePath("/captain");
  revalidatePath("/me");
}

export async function deactivatePlayer(
  playerId: string,
  formData?: FormData,
) {
  void formData;
  if (!(await canAccessCaptain())) {
    throw new Error("Captain access required.");
  }

  await db
    .update(players)
    .set({ active: false })
    .where(eq(players.id, playerId));

  revalidatePath("/captain/roster");
  revalidatePath("/");
  revalidatePath("/captain");
  revalidatePath("/me");
}

export async function reactivatePlayer(
  playerId: string,
  formData?: FormData,
) {
  void formData;
  if (!(await canAccessCaptain())) {
    throw new Error("Captain access required.");
  }

  await db
    .update(players)
    .set({ active: true })
    .where(eq(players.id, playerId));

  revalidatePath("/captain/roster");
  revalidatePath("/");
  revalidatePath("/captain");
}
