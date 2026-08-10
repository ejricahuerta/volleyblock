/**
 * Idempotent schema sync for production DBs that predate full migrations.
 */
import { config } from "dotenv";
import postgres from "postgres";
import { resolvePostgresMigrateUrl } from "../lib/db-url";

config({ path: ".env.local", override: true });

async function main() {
  const url = resolvePostgresMigrateUrl();
  if (!url) throw new Error("Missing Postgres URL");

  const sql = postgres(url, {
    prepare: false,
    ssl: "require",
    max: 1,
    connect_timeout: 30,
  });

  try {
    await sql.unsafe(`
      DO $$ BEGIN
        CREATE TYPE "public"."player_role" AS ENUM('core', 'sub', 'captain');
      EXCEPTION WHEN duplicate_object THEN NULL;
      END $$;

      DO $$ BEGIN
        CREATE TYPE "public"."event_type" AS ENUM('practice', 'league');
      EXCEPTION WHEN duplicate_object THEN NULL;
      END $$;

      DO $$ BEGIN
        CREATE TYPE "public"."availability_status" AS ENUM('available', 'blocked', 'in', 'out');
      EXCEPTION WHEN duplicate_object THEN NULL;
      END $$;

      CREATE TABLE IF NOT EXISTS "players" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "name" varchar(100) NOT NULL,
        "role" "player_role" NOT NULL,
        "active" boolean DEFAULT true NOT NULL,
        "created_at" timestamp with time zone DEFAULT now() NOT NULL
      );

      ALTER TABLE "players" ADD COLUMN IF NOT EXISTS "active" boolean DEFAULT true NOT NULL;
      ALTER TABLE "players" ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone DEFAULT now() NOT NULL;

      CREATE TABLE IF NOT EXISTS "events" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "event_date" date NOT NULL,
        "event_type" "event_type" NOT NULL
      );

      DO $$ BEGIN
        ALTER TABLE "events" ADD CONSTRAINT "events_type_date_uidx" UNIQUE ("event_type", "event_date");
      EXCEPTION WHEN duplicate_object THEN NULL;
      END $$;

      CREATE TABLE IF NOT EXISTS "availability" (
        "player_id" uuid NOT NULL,
        "event_id" uuid NOT NULL,
        "status" "availability_status" NOT NULL,
        CONSTRAINT "availability_player_id_event_id_pk" PRIMARY KEY ("player_id", "event_id")
      );

      DO $$ BEGIN
        ALTER TABLE "availability"
          ADD CONSTRAINT "availability_player_id_players_id_fk"
          FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE cascade;
      EXCEPTION WHEN duplicate_object THEN NULL;
      END $$;

      DO $$ BEGIN
        ALTER TABLE "availability"
          ADD CONSTRAINT "availability_event_id_events_id_fk"
          FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade;
      EXCEPTION WHEN duplicate_object THEN NULL;
      END $$;

      CREATE TABLE IF NOT EXISTS "practice_slots" (
        "player_id" uuid NOT NULL,
        "day" date NOT NULL,
        "hour" integer NOT NULL,
        "status" "availability_status" DEFAULT 'blocked' NOT NULL,
        CONSTRAINT "practice_slots_player_id_day_hour_pk" PRIMARY KEY ("player_id", "day", "hour")
      );

      DO $$ BEGIN
        ALTER TABLE "practice_slots"
          ADD CONSTRAINT "practice_slots_player_id_players_id_fk"
          FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE cascade;
      EXCEPTION WHEN duplicate_object THEN NULL;
      END $$;

      CREATE TABLE IF NOT EXISTS "recurring_blocks" (
        "player_id" uuid NOT NULL,
        "weekday" integer NOT NULL,
        "hour" integer NOT NULL,
        CONSTRAINT "recurring_blocks_player_id_weekday_hour_pk" PRIMARY KEY ("player_id", "weekday", "hour")
      );

      DO $$ BEGIN
        ALTER TABLE "recurring_blocks"
          ADD CONSTRAINT "recurring_blocks_player_id_players_id_fk"
          FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE cascade;
      EXCEPTION WHEN duplicate_object THEN NULL;
      END $$;
    `);

    const cols = await sql`
      select column_name
      from information_schema.columns
      where table_schema = 'public' and table_name = 'players'
      order by ordinal_position
    `;
    console.log(
      "players columns:",
      cols.map((row) => row.column_name).join(", "),
    );

    const tables = await sql`
      select table_name from information_schema.tables
      where table_schema = 'public'
        and table_name in ('players','events','availability','practice_slots','recurring_blocks')
      order by table_name
    `;
    console.log(
      "tables:",
      tables.map((row) => row.table_name).join(", "),
    );
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
