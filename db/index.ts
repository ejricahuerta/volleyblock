import { config as loadEnv } from "dotenv";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { resolvePostgresUrl } from "@/lib/db-url";
import * as schema from "./schema";

const envPath = join(process.cwd(), ".env.local");
if (existsSync(envPath)) {
  // Override shell placeholders (e.g. leftover localhost POSTGRES_URL)
  loadEnv({ path: envPath, override: true });
}

function createDb() {
  const url = resolvePostgresUrl();
  if (!url) {
    throw new Error(
      "Missing Supabase/Postgres URL. Check VOLLEYBLOCK_POSTGRES_URL in .env.local.",
    );
  }

  const client = postgres(url, {
    prepare: false,
    max: 1,
    ssl: "require",
    connect_timeout: 30,
    idle_timeout: 20,
  });

  return drizzle(client, { schema });
}

export const db = createDb();
