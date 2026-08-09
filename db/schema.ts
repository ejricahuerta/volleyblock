import {
  boolean,
  date,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  timestamp,
  uuid,
  varchar,
  unique,
} from "drizzle-orm/pg-core";

export const playerRoleEnum = pgEnum("player_role", ["core", "sub", "captain"]);
export const eventTypeEnum = pgEnum("event_type", ["practice", "league"]);
export const availabilityStatusEnum = pgEnum("availability_status", [
  "available",
  "blocked",
  "in",
  "out",
]);

export const players = pgTable("players", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  role: playerRoleEnum("role").notNull(),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const events = pgTable(
  "events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    eventDate: date("event_date").notNull(),
    eventType: eventTypeEnum("event_type").notNull(),
  },
  (table) => [
    unique("events_type_date_uidx").on(table.eventType, table.eventDate),
  ],
);

export const availability = pgTable(
  "availability",
  {
    playerId: uuid("player_id")
      .notNull()
      .references(() => players.id, { onDelete: "cascade" }),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    status: availabilityStatusEnum("status").notNull(),
  },
  (table) => [primaryKey({ columns: [table.playerId, table.eventId] })],
);

/** Hourly practice blocks: hour is local start hour 9–23 (9am–midnight).
 *  status `available` = one-off override that clears a recurring block for that day.
 */
export const practiceSlots = pgTable(
  "practice_slots",
  {
    playerId: uuid("player_id")
      .notNull()
      .references(() => players.id, { onDelete: "cascade" }),
    day: date("day").notNull(),
    hour: integer("hour").notNull(),
    status: availabilityStatusEnum("status").notNull().default("blocked"),
  },
  (table) => [primaryKey({ columns: [table.playerId, table.day, table.hour] })],
);

/** Recurring default blocks (e.g. work). weekday: 0=Mon … 6=Sun. */
export const recurringBlocks = pgTable(
  "recurring_blocks",
  {
    playerId: uuid("player_id")
      .notNull()
      .references(() => players.id, { onDelete: "cascade" }),
    weekday: integer("weekday").notNull(),
    hour: integer("hour").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.playerId, table.weekday, table.hour] }),
  ],
);

export type Player = typeof players.$inferSelect;
export type Event = typeof events.$inferSelect;
export type Availability = typeof availability.$inferSelect;
export type PracticeSlot = typeof practiceSlots.$inferSelect;
export type RecurringBlock = typeof recurringBlocks.$inferSelect;
export type PlayerRole = Player["role"];
export type EventType = Event["eventType"];
export type AvailabilityStatus = Availability["status"];
