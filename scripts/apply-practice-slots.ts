import { config } from "dotenv";
import postgres from "postgres";
import { resolvePostgresMigrateUrl } from "../lib/db-url";

config({ path: ".env.local", override: true });

async function main() {
  const url = resolvePostgresMigrateUrl();
  if (!url) throw new Error("Missing postgres URL");

  const sql = postgres(url, { prepare: false, max: 1, ssl: "require" });

  await sql`
    CREATE TABLE IF NOT EXISTS "practice_slots" (
      "player_id" uuid NOT NULL,
      "day" date NOT NULL,
      "hour" integer NOT NULL,
      "status" "availability_status" DEFAULT 'blocked' NOT NULL,
      CONSTRAINT "practice_slots_player_id_day_hour_pk" PRIMARY KEY ("player_id", "day", "hour"),
      CONSTRAINT "practice_slots_player_id_players_id_fk"
        FOREIGN KEY ("player_id") REFERENCES "public"."players"("id")
        ON DELETE cascade ON UPDATE no action
    )
  `;

  await sql`
    DO $$ BEGIN
      ALTER TABLE "practice_slots"
        ADD CONSTRAINT "practice_slots_hour_range"
        CHECK ("hour" >= 9 AND "hour" <= 23);
    EXCEPTION
      WHEN duplicate_object THEN NULL;
    END $$
  `;

  console.log("practice_slots ready");
  await sql.end();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
