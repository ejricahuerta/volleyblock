import { config } from "dotenv";
import postgres from "postgres";
import { resolvePostgresMigrateUrl } from "../lib/db-url";

config({ path: ".env.local", override: true });

async function main() {
  const url = resolvePostgresMigrateUrl();
  if (!url) throw new Error("Missing postgres URL");
  const sql = postgres(url, { prepare: false, max: 1, ssl: "require" });

  await sql`
    CREATE TABLE IF NOT EXISTS "recurring_blocks" (
      "player_id" uuid NOT NULL,
      "weekday" integer NOT NULL,
      "hour" integer NOT NULL,
      CONSTRAINT "recurring_blocks_player_id_weekday_hour_pk"
        PRIMARY KEY ("player_id", "weekday", "hour"),
      CONSTRAINT "recurring_blocks_player_id_players_id_fk"
        FOREIGN KEY ("player_id") REFERENCES "public"."players"("id")
        ON DELETE cascade ON UPDATE no action
    )
  `;

  await sql`
    DO $$ BEGIN
      ALTER TABLE "recurring_blocks"
        ADD CONSTRAINT "recurring_blocks_weekday_range"
        CHECK ("weekday" >= 0 AND "weekday" <= 6);
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$
  `;

  await sql`
    DO $$ BEGIN
      ALTER TABLE "recurring_blocks"
        ADD CONSTRAINT "recurring_blocks_hour_range"
        CHECK ("hour" >= 9 AND "hour" <= 23);
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$
  `;

  console.log("recurring_blocks ready");
  await sql.end();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
