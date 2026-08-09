import { config } from "dotenv";
import { drizzle } from "drizzle-orm/postgres-js";
import { eq } from "drizzle-orm";
import postgres from "postgres";
import { players, type PlayerRole } from "../db/schema";
import { resolvePostgresMigrateUrl } from "../lib/db-url";

config({ path: ".env.local", override: true });

const ROSTER: { name: string; role: PlayerRole }[] = [
  { name: "Queenie", role: "captain" },
  { name: "Ed", role: "captain" },
  { name: "Ricky", role: "core" },
  { name: "Philip", role: "core" },
  { name: "Lester", role: "core" },
];

async function main() {
  const url = resolvePostgresMigrateUrl();
  if (!url) {
    throw new Error(
      "Set POSTGRES_URL or VOLLEYBLOCK_POSTGRES_URL before seeding.",
    );
  }

  const client = postgres(url, { prepare: false, max: 1 });
  const db = drizzle(client);

  const existing = await db.select().from(players);

  for (const entry of ROSTER) {
    const found = existing.find(
      (row) => row.name.toLowerCase() === entry.name.toLowerCase(),
    );
    if (found) {
      if (found.role !== entry.role || !found.active) {
        await db
          .update(players)
          .set({ role: entry.role, active: true })
          .where(eq(players.id, found.id));
        console.log(`Updated ${entry.name} → ${entry.role}`);
      } else {
        console.log(`${entry.name} already ${entry.role}`);
      }
      continue;
    }

    await db.insert(players).values({
      name: entry.name,
      role: entry.role,
      active: true,
    });
    console.log(`Seeded ${entry.role}: ${entry.name}`);
  }

  const placeholder = existing.find((row) => row.name === "Captain");
  if (placeholder) {
    await db.delete(players).where(eq(players.id, placeholder.id));
    console.log("Removed placeholder Captain row");
  }

  await client.end();
  process.exit(0);
}

main().catch(async (error) => {
  console.error(error);
  process.exit(1);
});
