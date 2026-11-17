# Cargo Service

REST API for one international cargo company. It serves the admin panel, customer website, customer mobile app, and warehouse application from a single NestJS process.

Swagger UI: `http://localhost:3000/api/docs`

## Local setup

Requirements: Node.js 22+, Docker with Compose.

```bash
cp .env.example .env
docker compose up -d
npm install
npx prisma migrate deploy
npm run prisma:seed
npm run start:dev
```

Production build:

```bash
npm run build
npm run start:prod
```

The seed script refuses to run when `NODE_ENV=production`. Every password it inserts is a development-only value and must be replaced before any shared or production database is used.

## Development accounts

These accounts exist only after `npm run prisma:seed`.

| Email | Password | Role | Warehouse |
| --- | --- | --- | --- |
| superadmin@cargo.local | DevOnly-SuperAdmin-123! | SUPER_ADMIN | all |
| ops@cargo.local | DevOnly-OpsAdmin-123! | OPERATIONS_ADMIN | all operations |
| finance@cargo.local | DevOnly-Finance-123! | FINANCE | all |
| cn.staff@cargo.local | DevOnly-Warehouse-123! | WAREHOUSE_STAFF | CAN-GZ |
| ub.staff@cargo.local | DevOnly-Warehouse-123! | WAREHOUSE_STAFF | ULN-UB |
| counter@cargo.local | DevOnly-Counter-123! | COUNTER_STAFF | ULN-UB |
| driver.user@cargo.local | DevOnly-Driver-123! | DRIVER | ULN-UB |
| anu@cargo.local | DevOnly-Customer-123! | CUSTOMER | cargo code CARGO-DEVANU01 |
| bat@cargo.local | DevOnly-Customer-123! | CUSTOMER | cargo code CARGO-DEVBAT01 |

Staff sign in at `POST /api/v1/auth/staff/login`. Customers sign in at `POST /api/v1/auth/login`.

## Commands

```bash
npm run start:dev      # watch mode
npm test               # unit tests
npm run test:e2e       # API tests, including the cargo lifecycle
npm run lint
npm run prisma:deploy  # apply migrations to the configured database
npm run prisma:seed
```

`npm run test:e2e` starts an embedded PostgreSQL process, applies `prisma/migrations/20261116120000_init/migration.sql`, and exercises the HTTP API. It does not need Docker.

## Infrastructure

`docker-compose.yml` starts:

- PostgreSQL 16 on port 5432 (`cargo` / `cargo`, database `cargo`)
- Redis 7 on port 6379
- MinIO on ports 9000 and 9001 (`minioadmin` / `minioadmin`, bucket `cargo-packages`)

Set `REDIS_ENABLED=false` to keep notification jobs in PostgreSQL and process them with the in-process poller. Set `STORAGE_DRIVER=memory` only for local experiments. Production startup rejects memory storage, wildcard CORS, short JWT secrets, and `DEV_LOG_RESET_TOKEN=true`.

## API notes

- Prefix: `/api/v1`
- Auth header: `Authorization: Bearer <access token>`
- Refresh token: JSON body or httpOnly cookie `cargo_refresh`
- Idempotent routes require header `Idempotency-Key` (8–200 characters). A replay returns `Idempotency-Replayed: true`.
- Money and weights are decimal strings. The server uses decimal arithmetic.
- Successful bodies are `{ data, meta? }`. Errors are `{ statusCode, error, code, message, details, path, timestamp }`.
- List endpoints accept `page`, `pageSize`, and the filters documented on each operation in Swagger.

Further reading:

- [Architecture](docs/ARCHITECTURE.md)
- [Endpoint inventory](docs/API.md)
- [Implemented, deferred, and blocked work](docs/STATUS.md)
