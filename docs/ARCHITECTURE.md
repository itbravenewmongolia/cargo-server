# Architecture

One NestJS process, one PostgreSQL database, one cargo company. Redis and S3-compatible storage are optional infrastructure. There is no tenant column and no second company boundary.

## Request path

`src/main.ts` loads environment variables, applies Helmet, cookie parsing, CORS from `CORS_ORIGINS`, a global validation pipe, and the `/api/v1` prefix. Swagger is mounted at `/api/docs` and is excluded from the prefix.

`AppModule` registers, in order:

1. Throttler guard. Auth routes are limited to 20 requests per minute. Tests set `THROTTLE_DISABLED=true`.
2. JWT guard. `@Public()` opts out.
3. Permissions guard. `@Permissions(...)` and `@CustomerOnly()` declare access.
4. Serialize interceptor. Prisma `Decimal`, `Date`, and `bigint` become JSON-safe values.
5. Idempotency interceptor. Routes marked `@Idempotent()` store a hash of the raw body for 24 hours.

Controllers validate DTOs and call services. Services own transactions and business rules.

## Identity

Access tokens carry `{ sub, typ: 'access' }` and last 15 minutes by default. Every request reloads roles, permissions, warehouse ids, and the customer id from PostgreSQL. A deactivated user receives 401.

Refresh tokens carry `{ sub, typ: 'refresh', fam, jti }`. The database stores the SHA-256 hash. Rotation revokes the presented token and issues a new one in the same family. Reuse of a revoked token revokes the whole family.

Password reset tokens are opaque, stored as SHA-256 hashes, single-use, and expire. The forgot-password response is the same whether or not the email exists. In development the token is delivered to the in-memory mailbox and, when `DEV_LOG_RESET_TOKEN=true`, written to the log. Production refuses that flag.

Passwords use Argon2id and must be 10–72 characters with a letter and a number.

## Authorization

Permissions live in `src/modules/roles/rbac.catalog.ts` and are upserted on startup and during seed.

| Role | Scope |
| --- | --- |
| SUPER_ADMIN | every permission |
| OPERATIONS_ADMIN | customers, warehouses, packages, shipments, routes, tariffs read, reports |
| FINANCE | invoices, payments, refunds, tariffs, reports, all warehouses |
| WAREHOUSE_STAFF | receive, measure, photograph, locate, identify, reconcile, transition inside assigned warehouses |
| DRIVER | read shipments and packages |
| COUNTER_STAFF | read packages, customers, invoices; release packages inside assigned warehouses |
| CUSTOMER | no staff permissions |

Customer routes use the customer id on the authenticated user. A customer id in a request body is ignored for ownership checks. Staff warehouse routes call `WarehouseAccessService`, which allows `warehouses.access.all` or a row in `UserWarehouseAccess`.

## Package lifecycle

`evaluateTransition` in `src/modules/packages/package-state.ts` is the only status writer. It checks the current status, the requested status, the actor permission, shipment context, and required evidence. Each accepted change inserts an immutable `PackageEvent`. Database triggers reject updates and deletes of `PackageEvent` and `ShipmentEvent`.

`DELIVERED` is reachable only through `POST /api/v1/packages/:id/release`. `READY_FOR_DISPATCH` requires a recorded weight. Transit and customs statuses require a shipment. Exception statuses require a note of at least three characters. `ON_HOLD` stores the status to resume. `CANCELLED` and `DELIVERED` are terminal.

Shipment arrival moves eligible packages to `ARRIVED_AT_DESTINATION` and reports the rest. It does not mark them physically received. Reconciliation does that when a destination scan matches the manifest. Unscanned eligible packages become `MISSING`. Unexpected scans are reported and left unchanged.

## Money

`src/modules/pricing/pricing.calculator.ts` uses `decimal.js`. Volumetric weight is `(L × W × H) / divisor`, rounded to three decimal places. Chargeable weight follows the tariff rule: actual, volumetric, or the greater of the two. The minimum charge applies to freight, then additional fees are added and rounded half-up. Historical invoice lines store the tariff id, rule snapshot, and amounts. Later tariff edits do not change them.

Currency conversion happens only when the caller supplies an exchange rate and a source. The rate means target-currency units per one unit of the charge currency.

## Notifications

Business transactions insert `OutboxEvent` rows in the same database transaction as the package or shipment change. A unique dedupe key is checked before insert. With `REDIS_ENABLED=true`, BullMQ polls the outbox. Otherwise an in-process timer does, unless `NOTIFICATION_POLL=false`. Delivery attempts are recorded. Retries wait 30 seconds, 2 minutes, 8 minutes, and 30 minutes, up to five attempts.

SMS and push use mock adapters. In-app notifications are real rows the customer can list and mark read.

## Files

`STORAGE_DRIVER=s3` creates a private presigned upload and a private download URL through the AWS SDK. Local MinIO is the intended S3 endpoint. `STORAGE_DRIVER=memory` keeps bytes in the process for tests. Uploads accept JPEG, PNG, and WebP up to 10 MB. Unconfirmed uploads older than 24 hours can be abandoned by the cleanup routine.

## Data integrity

Partial unique indexes enforce one active shipment membership per package, one active cargo code per customer and warehouse, and unique package identifiers per carrier. Important writes use interactive Prisma transactions. Users are deactivated rather than deleted so audit and event history keep their actor references.
