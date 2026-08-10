# 1 Inch Vert · Team Hub

Mobile-first practice availability and Friday league absence tracking for **1 Inch Vert**, styled with the [6ixback.ca](https://6ixback.ca) design language.

## Stack

- Next.js App Router + TypeScript
- Supabase / Vercel Postgres via Drizzle ORM (`postgres.js`)
- Edge proxy team-code auth + name identity (form or `?code=&name=`)
- 6ixBack cream / ink / orange theme (Fraunces + Inter + JetBrains Mono)
- Player shell: bottom nav (Team / Mine / League), top bar, action sheets

## Local setup

1. Copy env and fill in Postgres:

```bash
cp .env.example .env.local
```

2. Apply schema:

```bash
npm run db:migrate
```

Or run [`db/migrations/0000_init.sql`](db/migrations/0000_init.sql) in the Vercel / Neon SQL console.

3. Optional seed (adds a captain row):

```bash
npm run db:seed
```

4. Start the app:

```bash
npm run dev
```

5. Open with name + team code:

- Form: `http://localhost:3000/unauthorized`
- Deep link: `http://localhost:3000/?code=1inch&name=Ed` (name is case-insensitive)
- Captain unlock: `http://localhost:3000/?code=1inch&name=Queenie&admin=true`

## Deploy on Vercel

1. Create a Vercel project from this repo.
2. Add a **Postgres** store (Vercel Marketplace / Neon) and link it so `POSTGRES_URL` is injected.
3. Set `TEAM_ACCESS_CODE` (default `1inch` if unset).
4. Run the SQL migration against the production database.
5. Deploy. Share `https://<domain>/?code=<TEAM_ACCESS_CODE>&name=<PlayerName>` with the roster (names are case-insensitive). Captains also get `&admin=true` or a `captain` role player. Or use the name + code form at `/unauthorized`.

## Scripts

| Script | Purpose |
|---|---|
| `npm run dev` | Local Next.js server |
| `npm run build` | Production build |
| `npm run db:generate` | Generate Drizzle migrations from schema |
| `npm run db:migrate` | Push SQL migrations via drizzle-kit |
| `npm run db:seed` | Insert optional captain row |

## Roles

- **Core / Captain** — practice poll + league absences
- **Sub** — practice poll only
- **Captain dashboard** — league matrix, practice heatmap, roster CRUD
