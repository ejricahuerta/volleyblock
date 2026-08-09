CREATE TYPE "public"."player_role" AS ENUM('core', 'sub', 'captain');
CREATE TYPE "public"."event_type" AS ENUM('practice', 'league');
CREATE TYPE "public"."availability_status" AS ENUM('available', 'blocked', 'in', 'out');

CREATE TABLE "players" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "name" varchar(100) NOT NULL,
  "role" "player_role" NOT NULL,
  "active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "events" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "event_date" date NOT NULL,
  "event_type" "event_type" NOT NULL,
  CONSTRAINT "events_type_date_uidx" UNIQUE("event_type", "event_date")
);

CREATE TABLE "availability" (
  "player_id" uuid NOT NULL,
  "event_id" uuid NOT NULL,
  "status" "availability_status" NOT NULL,
  CONSTRAINT "availability_player_id_event_id_pk" PRIMARY KEY ("player_id", "event_id"),
  CONSTRAINT "availability_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action,
  CONSTRAINT "availability_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action
);
