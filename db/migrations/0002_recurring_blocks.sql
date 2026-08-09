CREATE TABLE IF NOT EXISTS "recurring_blocks" (
  "player_id" uuid NOT NULL,
  "weekday" integer NOT NULL,
  "hour" integer NOT NULL,
  CONSTRAINT "recurring_blocks_player_id_weekday_hour_pk" PRIMARY KEY ("player_id", "weekday", "hour"),
  CONSTRAINT "recurring_blocks_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action,
  CONSTRAINT "recurring_blocks_weekday_range" CHECK ("weekday" >= 0 AND "weekday" <= 6),
  CONSTRAINT "recurring_blocks_hour_range" CHECK ("hour" >= 9 AND "hour" <= 23)
);
