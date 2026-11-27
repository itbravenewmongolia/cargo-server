# Architecture audit

Audit date: 2026-11-18. Phase A only. No source files were changed.

Labels used below: CONFIRMED REQUIREMENT, RECOMMENDATION, UNRESOLVED BUSINESS RULE, EXISTING IMPLEMENTATION, MISSING IMPLEMENTATION.

## What is actually running

The brief describes a NestJS backend. That description matches the stale document `docs/ARCHITECTURE.md` (`src/main.ts`, `/api/v1`, Nest guards). Those files are not in `src/`.

EXISTING IMPLEMENTATION: the process that `npm run start` launches is Express + TypeScript (`tsx`), entry `src/index.ts`, app `src/app.ts`. HTTP prefix is `/admin`, not `/api/v1`. Health check is `GET /api/test`.

`package.json` still lists unused Nest packages (`@nestjs/common`, `@nestjs/core`, and others). They are not imported by `src/index.ts`. Classification: REMOVE_CANDIDATE after a later cleanup, not during this audit.

The Admin Panel is a separate Next.js app at `../cargo-admin`. It runs `next dev -p 3001` and proxies `/admin/:path*` to `NEXT_PUBLIC_API_HOST` (`next.config.js`). `.env.local` points that host at `http://localhost:3000`.

There is no Flutter app and no customer web route in this server. `src/router/customer/index.ts` exports an empty router. `cargo-web` exists beside this repo and was not treated as the Admin Panel.

## Runtime shape

```
cargo-admin :3001
  rewrite /admin/*  ->  cargo-server :3000
                           Express routers in src/router/admin/*
                           src/db/store.ts  (mongoose-like calls)
                           src/db/prisma.ts (PrismaClient)
                           PostgreSQL wire protocol
```

Auth: email + password, JWT `typ=ADMIN`, `scp=AUTHORIZED`, cookie `CARGO.sec`, also `Authorization: Bearer`. Super admin bypasses permission rows (`src/middlewares/admin-auth.ts`). Other staff load `Permission` rows for their role. Warehouse scope is `Admin.warehouseIds` (`src/utils/warehouse-access.ts`). Empty list or super admin means all warehouses.

## Module classification

| Area | Path | Class | Note |
| --- | --- | --- | --- |
| HTTP app | `src/app.ts`, `src/index.ts` | KEEP | Express, not Nest |
| Admin CRUD | `src/router/admin/*` | EXTEND | Generic CRUD, missing scan/receive/reconcile screens' APIs |
| Domain rules | `src/utils/cargo-links.ts`, `src/utils/quote-cargo.ts` | EXTEND | One status field mixes custody, payment, and exceptions |
| Persistence adapter | `src/db/store.ts`, `src/db/prisma.ts` | KEEP for now | See storage analysis. Do not add another ORM in Phase A |
| Schema | `prisma/schema.prisma` | KEEP as current schema file | Conflicts with the "no Prisma" instruction. Do not extend it until approved |
| Local database launcher | `scripts/dev.sh`, `scripts/run-api.sh` | KEEP | Embedded Postgres via PGlite |
| Stale Nest docs | `docs/ARCHITECTURE.md`, `docs/API.md`, `docs/STATUS.md` | SIMPLIFY later | Describe a Nest app that is not in `src/` |
| Music-school leftovers | `src/model/Room.ts`, `src/model/PhoneVerification.ts`, `src/constant/ENROLLMENT.ts`, `src/router/admin/auth/otp/*` | REMOVE_CANDIDATE | Not mounted by `src/router/admin/index.ts` for OTP if the folder is leftover; not part of cargo workflow |
| QPay | `src/utils/payments/qpay.ts`, `src/3dparty/qpay.ts` | DEFER | Not used by admin payment create |
| Customer API | `src/router/customer/index.ts` | DEFER | Empty. Customer apps are future |
| Images | `src/utils/r2.ts`, `src/utils/image-router.ts` | DEFER for MVP photos | Upload expects Cloudflare R2. No package-photo link |

## Conflict with the Phase A storage instruction

The instruction says PostgreSQL and Prisma are not in use and must not be introduced. Inspection shows both are already the live persistence path:

- `prisma/schema.prisma` datasource provider is `postgresql`.
- `src/db/prisma.ts` constructs `PrismaClient`.
- `src/index.ts` calls `prisma.$connect()` before `listen`.
- `package.json` depends on `@prisma/client` and `prisma`.
- Local start (`scripts/dev.sh`) launches `@electric-sql/pglite-socket` on `127.0.0.1:5433` and stores files in `.data/pglite`.

RECOMMENDATION: do not rip Prisma out during the MVP, and do not install a second ORM. Treat the current adapter as the local persistence mechanism until a storage change is explicitly approved. A future production database can replace `src/db/store.ts` without adopting Prisma as a long-term standard. Details are in `FUTURE_POSTGRESQL_PLAN.md`.

## What already matches the cargo workflow

- Customer has a unique `cargoCode` (`src/router/admin/customer/create.ts`). It is typed by staff, not issued as a permanent sequence.
- Package has a generated `code`, origin, current, and destination warehouse, weight, dimensions, tracking number, tariff snapshot (`src/router/admin/package/create.ts`).
- Shipment is created as `DRAFT` and then status moves forward (`src/utils/cargo-links.ts`).
- Invoice lines snapshot freight and fees. Payment cannot exceed outstanding (`src/router/admin/payment/create.ts` via `applyPaymentToInvoice`).
- `requirePaymentBeforeRelease` can block `DELIVERED` when an invoice still has a balance (`assertReleaseAllowed`). Default in schema is `false`.

## What does not match

MISSING IMPLEMENTATION, with file evidence:

- No inventory movement table. Stock is implied by `Package.currentWarehouse` and `Package.status`.
- Creating a draft shipment calls `syncShipmentPackages`, which immediately sets package status to `READY_FOR_DISPATCH` (`src/router/admin/shipment/create.ts`). CONFIRMED REQUIREMENT says a draft must not change inventory or custody.
- Moving a shipment to `ARRIVED`, `RECONCILING`, or `CLOSED` sets every attached package to `ARRIVED_AT_DESTINATION` and `currentWarehouse` to the destination (`packageStatusForShipment` in `src/utils/cargo-links.ts`). CONFIRMED REQUIREMENT says arrival must not mark every package received.
- No per-package destination scan, missing/unexpected/damaged reconciliation, or storage location.
- No carrier entity. The "carrier" is absent. A shipment only has a route between two warehouses.
- No exception record type separate from package status (`UNIDENTIFIED`, `DAMAGED`, `MISSING` are statuses in `src/constant/CARGO.ts`).
- No original vs corrected measurement history.
- No package photographs linked to a package. Image upload is a generic R2 endpoint.
- No pickup OTP, recipient verification, or partial release of one paid package while siblings stay in stock. Release checks the latest invoice outstanding for that package, and the setting is off by default.
- Pricing is calculated at foreign receive time in `package/create.ts`, not deferred to Mongolia.
- No audit log table. `createdBy` / `deletedBy` exist on some rows only.
- Staff roles are free-form `Role` names plus boolean flags. The named roles `WAREHOUSE_MANAGER`, `WAREHOUSE_STAFF`, and `CUSTOMER` are not seeded.

## Admin Panel

EXISTING IMPLEMENTATION: generic CRUD pages in `cargo-admin/src/app/(private)/` for dashboard, customers, packages, shipments, warehouses, routes, tariffs, invoices, payments, staff, roles, notifications, settings. Navigation is `cargo-admin/src/config/nav.ts`. API client is `cargo-admin/src/apis/resources.ts`.

MISSING IMPLEMENTATION: foreign receiving, handover confirmation, incoming scan, reconciliation, pickup/delivery, exceptions, and audit history screens.

## Tests

No `*.spec.ts` or `*.test.ts` under `cargo-server/src` or `cargo-admin/src`. `scripts/admin-flow.ts` is a scripted HTTP flow (login, seeded warehouses, one package quote, dispatch, one invoice, one payment). It was not re-run for this audit. It does not cover the 24 scenarios in `TEST_PLAN.md`.

`package.json` still has Jest scripts pointing at `test/jest-unit.json` and `test/jest-e2e.json`. Those Nest-era configs were not treated as passing tests.

## Local startup (evidence)

- Backend: `npm run start` or `npm run dev` runs `scripts/dev.sh`, which starts PGlite on port 5433 when that port is closed, then `scripts/run-api.sh` (migrate deploy, then the API).
- Admin: `npm run dev` in `cargo-admin` (`next dev -p 3001`).
- Seed login written by `src/initialize/admin.ts`: `SUPER_ADMIN_EMAIL` / `SUPER_ADMIN_PASSWORD`, defaults `admin@cargo.mn` / `Aa123123` in `src/config/env.schema.ts`.
- `docker-compose.yml` defines Postgres 16 on port 5432 (`cargo` / `cargo`). That is not what `scripts/dev.sh` connects to. `.env` in this workspace points at `127.0.0.1:5433`.
