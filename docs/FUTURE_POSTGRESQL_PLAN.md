# Future PostgreSQL plan

Not approved. Not implemented. Prisma stays only because it is already the local engine. This plan does not add a dependency.

## Current fact

Local development already speaks PostgreSQL through Prisma and PGlite (`EXISTING_STORAGE_ANALYSIS.md`). Production Postgres would be a second step: a real server, backups, and constraints. It should not be required to finish the Admin Panel workflow.

## Do not use Prisma as the long-term production layer

RECOMMENDATION. Freeze `prisma/schema.prisma` as the local MVP schema. When production Postgres is requested, choose one of these after a short spike. None is installed now.

| Option | Fit | Why it is not chosen yet |
| --- | --- | --- |
| node-postgres (`pg`) | Already a dependency (`package.json`) | SQL lives in repositories. More boilerplate, no hidden schema |
| Kysely | Typed SQL, migrations are plain SQL | New dependency. Needs approval |
| Drizzle | Schema in TypeScript, SQL migrations | New dependency. Easy to confuse with Prisma |
| TypeORM | Decorators, Nest-like | The running app is Express. Heavier than the current store |

RECOMMENDATION. Prefer `pg` or Kysely behind the functions that already concentrate rules (`src/utils/cargo-links.ts` and the future receive, handover, reconcile, price, and release functions). Do not build a generic repository for every CRUD model before those commands exist.

## What the production schema should add

- Foreign keys from package to customer (nullable for unknown parcels), warehouse, shipment, and carrier.
- Unique internal package code.
- Unique active customer cargo code.
- A unique partial index so one package has at most one open confirmed handover.
- `numeric` money, not `float`.
- Append-only `inventory_movements` and `audit_events`.
- Transactions around confirm handover, per-package receive, payment plus allocation, and release.
- Idempotency key on receive and payment, unique per staff action id.

PGlite can run many of these SQL features, but the current Prisma models do not declare the foreign keys, and `src/db/store.ts` does not open a transaction. Turning those on is a schema change and needs approval.

## Migration from local data

1. Stop writes.
2. Dump `.data/pglite` with `pg_dump` against port 5433, or copy tables with `pg`.
3. Load into production Postgres.
4. Add foreign keys only after orphan ids are listed and fixed.
5. Keep the dump. Do not drop `.data/pglite` until a read-only check of package counts matches.

There is no second customer or company id. A single database is enough.

## Backups and concurrency

Production needs a nightly dump and a restore drill. Local PGlite has neither.

Concurrent scans need `SELECT … FOR UPDATE` on the package row inside the receive transaction, or a unique idempotency key. The local one-connection PGlite setup cannot demonstrate that.

## Critical limitation

The MVP workflow can be built on the current store if every multi-row action is written in one function and tests accept crash windows (TC23). If the business requires that a handover cannot partially apply even on local disk, stop and approve either Prisma `$transaction` on the existing client or a move to SQL transactions. This audit does not pick one.

## Explicitly out of scope until asked

- Installing Postgres via Docker as the daily database.
- Replacing PGlite.
- Generating new Prisma migrations for carriers, movements, or audit.
- Customer apps, Flutter, R2 as a requirement, Kuaidi100, 17TRACK.
