"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { events } from "@/db/schema";
import { canAccessCaptain } from "@/lib/auth";
import { generateFridayDates } from "@/lib/league";

const practiceDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export async function generateLeagueFridays(formData?: FormData) {
  void formData;
  if (!(await canAccessCaptain())) {
    throw new Error("Captain access required.");
  }

  const fridays = generateFridayDates();

  for (const eventDate of fridays) {
    await db
      .insert(events)
      .values({
        eventDate,
        eventType: "league",
      })
      .onConflictDoNothing({
        target: [events.eventType, events.eventDate],
      });
  }

  revalidatePath("/captain");
  revalidatePath("/me");
}

export async function addPracticeDate(formData: FormData) {
  if (!(await canAccessCaptain())) {
    throw new Error("Captain access required.");
  }

  const raw = String(formData.get("eventDate") ?? "");
  const eventDate = practiceDateSchema.parse(raw);

  await db
    .insert(events)
    .values({
      eventDate,
      eventType: "practice",
    })
    .onConflictDoNothing({
      target: [events.eventType, events.eventDate],
    });

  revalidatePath("/captain/practice");
  revalidatePath("/me");
}

export async function deletePracticeDate(
  eventId: string,
  formData?: FormData,
) {
  void formData;
  if (!(await canAccessCaptain())) {
    throw new Error("Captain access required.");
  }

  await db
    .delete(events)
    .where(and(eq(events.id, eventId), eq(events.eventType, "practice")));

  revalidatePath("/captain/practice");
  revalidatePath("/me");
}
