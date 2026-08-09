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

/** Neon leftovers from v0 / Marketplace can collide with Supabase VOLLEYBLOCK_* URLs. */
function isNeonUrl(url: string): boolean {
  return /neon\.tech|\.neon\./i.test(url);
}

function buildFromParts(): string | undefined {
  const host = readEnv("VOLLEYBLOCK_POSTGRES_HOST");
  const user = readEnv("VOLLEYBLOCK_POSTGRES_USER") || "postgres";
  const password = readEnv("VOLLEYBLOCK_POSTGRES_PASSWORD");
  const database = readEnv("VOLLEYBLOCK_POSTGRES_DATABASE") || "postgres";

  if (!host || !password || isLocalPlaceholder(host)) return undefined;

  return `postgresql://${encodeURIComponent(user)}:${encodeURIComponent(password)}@${host}:5432/${database}?sslmode=require`;
}

function firstUsable(candidates: Array<string | undefined>): string | undefined {
  for (const url of candidates) {
    if (url && !isLocalPlaceholder(url) && !isNeonUrl(url)) return url;
  }
  // Last resort: allow Neon if that's the only URL configured.
  for (const url of candidates) {
    if (url && !isLocalPlaceholder(url)) return url;
  }
  return undefined;
}

/** Resolve Postgres URL — prefer Supabase VOLLEYBLOCK_* over generic Neon POSTGRES_*. */
export function resolvePostgresUrl(): string | undefined {
  // Prefer session-mode / direct (5432) over transaction pooler (6543).
  const preferred = firstUsable([
    readEnv("VOLLEYBLOCK_POSTGRES_URL_NON_POOLING"),
    readEnv("VOLLEYBLOCK_POSTGRES_URL"),
    buildFromParts(),
    readEnv("POSTGRES_URL_NON_POOLING"),
    readEnv("POSTGRES_URL"),
    readEnv("DATABASE_URL"),
  ]);

  return preferred;
}

/** Prefer direct (non-pooler) connection for migrations / Node scripts. */
export function resolvePostgresMigrateUrl(): string | undefined {
  return (
    firstUsable([
      readEnv("VOLLEYBLOCK_POSTGRES_URL_NON_POOLING"),
      readEnv("POSTGRES_URL_NON_POOLING"),
    ]) ?? resolvePostgresUrl()
  );
}
