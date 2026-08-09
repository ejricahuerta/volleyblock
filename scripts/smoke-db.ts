import { config } from "dotenv";
import postgres from "postgres";
import { resolvePostgresUrl } from "../lib/db-url";

config({ path: ".env.local", override: true });

async function main() {
  const url = resolvePostgresUrl();
  if (!url) throw new Error("No postgres URL");
  const sql = postgres(url, { prepare: false, max: 1 });
  const rows = await sql`
    select name, role from players where active = true order by name
  `;
  console.log(rows);
  await sql.end();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
