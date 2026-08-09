import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";
import { resolvePostgresMigrateUrl } from "./lib/db-url";

config({ path: ".env.local", override: true });

export default defineConfig({
  schema: "./db/schema.ts",
  out: "./db/migrations",
  dialect: "postgresql",
  dbCredentials: {
    url: resolvePostgresMigrateUrl() ?? "",
  },
});
