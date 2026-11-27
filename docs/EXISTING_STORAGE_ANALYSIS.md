# Existing storage analysis

Inspection date: 2026-11-18. No storage code was changed.

## What the process actually uses

EXISTING IMPLEMENTATION.

| Piece | Evidence |
| --- | --- |
| ORM client | `src/db/prisma.ts` imports `PrismaClient` from `@prisma/client` |
| Schema | `prisma/schema.prisma`, `provider = "postgresql"` |
| Query wrapper | `src/db/store.ts` `defineModel()` maps `find`, `create`, `save`, `updateMany` onto Prisma delegates |
| Boot | `src/index.ts` calls `prisma.$connect()` and exits the process if that fails |
| Local engine | `scripts/dev.sh` runs `pglite-server` with `--db .data/pglite` on `127.0.0.1:5433` |
| Connection string | `.env` `DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5433/postgres?connection_limit=1&pgbouncer=true` |
| SQL migration | `prisma/migrations/20261117100000_express_postgres/migration.sql` |
| Alternate compose file | `docker-compose.yml` Postgres 16 on port 5432, user `cargo`. Not used by `scripts/dev.sh` |

This is PostgreSQL wire protocol plus Prisma. It is not MongoDB for the admin domain, not a JSON file store, and not an in-memory database.

`src/model/Room.ts` and `src/model/PhoneVerification.ts` still import `mongoose`. They are not used by `src/router/admin/index.ts`. The admin models (`src/model/Customer.ts` and the other cargo models) call `defineModel`.

PGlite is embedded Postgres compiled to WebAssembly, speaking the Postgres protocol on a TCP port. Files under `.data/pglite` are the local data directory (gitignored). Restarting the API without deleting that directory keeps rows, provided the same PGlite process or a new one opens the same directory.

## Why Prisma is already here

The instruction for this audit says not to install Prisma and not to assume PostgreSQL. Both are already installed and required to boot. Removing them would be a storage replacement and was not done.

`pgbouncer=true` is on the local URL because PGlite's socket server rejected Prisma named prepared statements (`prepared statement "s1" already exists`) during local login testing on 2026-11-17. `connection_limit=1` avoids extra sessions against that server. Those flags are a local workaround, not a product feature.

## Tables that exist

From `prisma/schema.prisma` `@@map` names:

`admins`, `roles`, `permissions`, `customers`, `warehouses`, `routes`, `tariffs`, `packages`, `shipments`, `invoices`, `payments`, `notifications`, `settings`, `images`, `last_codes`.

There is no table for inventory movements, carriers, exceptions, storage locations, measurement history, pickup codes, delivery jobs, or audit events.

Relations are UUID strings, not foreign keys. Example: `Package.customer` is `String @db.Uuid` with no `@relation`. The database will not reject a package whose customer id does not exist.

Partial unique indexes (email and business codes where `deletedAt` is null) are appended in the migration SQL. They are not expressed as Prisma `@@unique`, because Prisma cannot express the partial predicate. A later `prisma migrate dev` that diffs the database may try to drop those indexes. That has not been re-tested in this audit.

## What this storage can enforce

- Row persistence across API restart while `.data/pglite` is kept.
- Unique cargo codes and emails among non-deleted customers, if the partial index from the migration is present.
- Single-statement writes.

## What it cannot honestly guarantee

The store issues one Prisma call per `save`, `create`, or `updateMany`. `syncShipmentPackages` updates packages in a loop and then `updateMany` (`src/utils/cargo-links.ts`). There is no `prisma.$transaction` around handover, receiving, or payment plus release.

Consequences:

- A crash after some package rows update and before the shipment row updates leaves a mixed state.
- Two overlapping requests can both read "package not on a shipment" and both write. There is no row lock.
- Money is `Float` (`pricePerKg`, `freightAmount`, invoice totals). That is binary floating point, not a decimal money type.
- Soft delete plus application-level duplicate checks can race with the partial unique index. The index is the stronger guard when it exists.
- PGlite with one connection will queue or fail under concurrent admin users. It is a local tool, not a production concurrency story.
- `scripts/admin-flow.ts` truncates the test database. Do not point it at a database you need to keep.

CONFIRMED REQUIREMENT asks that partial failure must not silently corrupt inventory. The current adapter cannot promise that. This audit does not add a fake transaction layer.

## Mongo leftovers

`src/utils/error-handlers.ts` still handles `mongoose` cast and validation errors. Admin ids are UUID strings (`src/middlewares/validate.middleware.ts` uses `Joi.string().uuid()`). `src/utils/check-object-id.ts` still calls `mongoose.Types.ObjectId.isValid` and is unused by the admin routers found in this audit.

## Images

`src/utils/r2.ts` uploads bytes to Cloudflare R2 when all R2 env vars are set. `images` rows store the URL. Package create does not accept photo ids. If R2 is unset, upload returns a validation error and the API still boots.

## Recommendation

RECOMMENDATION. Keep this adapter for the local MVP. Do not install TypeORM, Drizzle, Kysely, or a second Prisma schema. Document every new write path that needs several rows, and keep those writes in one function so a later transaction wrapper has a single place to replace. Do not describe the current behavior as transactional.
