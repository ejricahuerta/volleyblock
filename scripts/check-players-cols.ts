import { config } from "dotenv";
import postgres from "postgres";
import { resolvePostgresUrl } from "../lib/db-url";

config({ path: ".env.local", override: true });

async function main() {
  const url = resolvePostgresUrl()!;
  const host = new URL(url.replace(/^postgres(ql)?:/i, "http:")).host;
  console.log("host", host);

  const sql = postgres(url, { prepare: false, ssl: "require", max: 1 });
  try {
    const cols = await sql`
      select column_name, data_type
      from information_schema.columns
      where table_schema = 'public' and table_name = 'players'
      order by ordinal_position
    `;
    console.log(cols);
    const rows = await sql`select id, name, role, active from players limit 5`;
    console.log(rows);
  } finally {
    await sql.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
