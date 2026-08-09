function cleanEnv(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim().replace(/^['"]|['"]$/g, "");
  return trimmed.length > 0 ? trimmed : undefined;
}

function readEnv(name: string): string | undefined {
  return cleanEnv(process.env[name]);
}

function isLocalPlaceholder(url: string): boolean {
  return /localhost|127\.0\.0\.1/i.test(url);
}

function buildFromParts(): string | undefined {
  const host = readEnv("VOLLEYBLOCK_POSTGRES_HOST");
  const user = readEnv("VOLLEYBLOCK_POSTGRES_USER") || "postgres";
  const password = readEnv("VOLLEYBLOCK_POSTGRES_PASSWORD");
  const database = readEnv("VOLLEYBLOCK_POSTGRES_DATABASE") || "postgres";

  if (!host || !password || isLocalPlaceholder(host)) return undefined;

  return `postgresql://${encodeURIComponent(user)}:${encodeURIComponent(password)}@${host}:5432/${database}?sslmode=require`;
}

/** Resolve Postgres URL from Vercel / Supabase marketplace env names. */
export function resolvePostgresUrl(): string | undefined {
  // Prefer session-mode / direct (5432) over transaction pooler (6543).
  // Transaction pooler often statement-timeouts simple queries with postgres.js.
  const candidates = [
    readEnv("POSTGRES_URL_NON_POOLING"),
    readEnv("VOLLEYBLOCK_POSTGRES_URL_NON_POOLING"),
    readEnv("POSTGRES_URL"),
    readEnv("VOLLEYBLOCK_POSTGRES_URL"),
    readEnv("DATABASE_URL"),
  ];

  for (const url of candidates) {
    if (url && !isLocalPlaceholder(url)) return url;
  }

  return buildFromParts();
}

/** Prefer direct (non-pooler) connection for migrations / Node scripts. */
export function resolvePostgresMigrateUrl(): string | undefined {
  const candidates = [
    readEnv("POSTGRES_URL_NON_POOLING"),
    readEnv("VOLLEYBLOCK_POSTGRES_URL_NON_POOLING"),
  ];

  for (const url of candidates) {
    if (url && !isLocalPlaceholder(url)) return url;
  }

  return resolvePostgresUrl();
}
