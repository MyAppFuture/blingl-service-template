# Blingl Service Template

A starter kit for building Blingl backend services — Fastify + Postgres + Redis + Supabase-backed JWT auth, all wired up in Docker.

## What this template provides

- **Fastify** server with structured logging (Pino)
- **Postgres** via Drizzle ORM + drizzle-kit migrations
- **Redis** client (ioredis) for caching / ephemeral state
- **JWT auth middleware** (`requireAuth`) that verifies Supabase access tokens via JWKS
- **Health check** endpoint (`/health`) verifying Postgres + Redis connectivity
- **Example authenticated endpoint** (`/whoami`) proving the JWT wiring works
- **Docker Compose** setup running all three services locally
- **Graceful shutdown** on SIGTERM/SIGINT

## What this template does NOT provide

- WebSockets / realtime (see the realtime-service template, Phase 6.5 of the chat build plan)
- Rate limiting (add per service)
- Background jobs / queues (add per service if needed)
- Monitoring / Sentry (add per service)
- Production deploy scripts (add per service)

## To create a new service from this template

1. `cp -r ~/blingl-service-template ~/blingl-<service-name>`
2. `cd ~/blingl-<service-name>`
3. `rm -rf .git && git init` — fresh history
4. Edit `server/package.json` — change the `"name"` field
5. Edit `docker-compose.yml`:
   - `POSTGRES_DB` → your service's DB name (e.g. `blingl_profile`)
   - Healthcheck `pg_isready -d <name>` — match
   - `DATABASE_URL` — match the DB name
6. Edit `.env.example` to match
7. Create your `.env` from `.env.example` with real Supabase creds
8. Define your schema in `server/db/schema.js`
9. `cd server && npm install`
10. `npm run db:generate` → drizzle creates migration files
11. `docker compose up --build`
12. `npm run db:migrate` → apply migrations
13. Test `curl http://localhost:3000/health` — should return 200

## Standards all Blingl services follow

- JWT auth via Supabase JWKS (ES256, verified on every authenticated request)
- Shared Redis namespace — use `<service>:<key>` convention (e.g. `profile:user:123`)
- `/health` endpoint that checks all downstream dependencies
- Structured JSON logging via Pino
- Parameterized SQL queries ($1, $2) — never string concatenation
- Graceful shutdown with SIGTERM handling
- Cursor-based pagination (not offset-based) for any list endpoint

## What to add per service

Only the unique business logic — schema tables, routes, domain-specific validation. The plumbing above is reusable and shouldn't be touched unless you're improving the template itself.

## Updating the template

When you learn something useful while building a service (new middleware pattern, better logging config, etc.), consider backporting to this template. Otherwise the template rots and stops being valuable.