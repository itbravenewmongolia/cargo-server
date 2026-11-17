# MVP status

Verified on this machine:

- `npx tsc --noEmit` completed with no errors.
- `npm test` passed: 4 suites, 22 tests (pricing, package transitions, invoice balances, notification backoff).
- `npm run test:e2e` passed: authentication and password reset, customer isolation, warehouse denial, duplicate barcode receipt, and the international lifecycle through dispatch, border, customs, arrival, reconciliation, pricing, invoice, manual payment replay, ready-for-pickup notification, cargo-code release, audit history, and a report query.

Docker was not available in this environment, so `prisma migrate deploy` was not executed against the Compose PostgreSQL service. The same migration SQL was applied to embedded PostgreSQL 18 by the end-to-end test. MinIO image tags in `docker-compose.yml` were not pulled here.

## Implemented

- Modular NestJS API under `/api/v1` with Swagger at `/api/docs`.
- Prisma schema, initial SQL migration, and development seed for one company, two warehouses, a route, a tariff, staff, and customers.
- JWT access tokens, hashed rotating refresh tokens, logout, password change, and single-use password reset.
- Role permissions and warehouse-scoped access.
- Customer registration, cargo codes, foreign warehouse address, own packages, invoices, payments, and notifications.
- Package receipt, measurements, photos metadata, shelf location, identification, transfers, and a centralized state machine with immutable events.
- Shipment create, manifest, dispatch, border, customs, arrival, reconciliation, load, and unload.
- Decimal pricing preview, invoice snapshots, finalize, void, PDF bytes, manual payments, allocations, refunds, and outstanding balance.
- Package release with recipient verification and duplicate-release protection.
- Transactional notification outbox, retry schedule, in-app records, and mock SMS and push adapters.
- Private upload initialization for S3-compatible storage, with an in-memory driver for tests.
- Operational and finance reports, audit log reads, and health checks.
- Idempotency keys on receive, dispatch, reconcile, release, and payment recording.

## Deferred

- Driver application and counter application. The `DRIVER` and `COUNTER_STAFF` roles and `POST /packages/:id/release` are in place.
- Designed invoice PDF template. `GET /invoices/:id/pdf` returns a plain pdfkit document with the invoice number, customer, lines, and totals.
- Exchange-rate table. Conversion runs only when a request supplies a rate and a source.
- Scheduled cleanup job for abandoned uploads. The service method exists and can be called by an operator job.
- Real email delivery for password reset. Development keeps the message in process memory.

## Blocked on provider credentials

- SMS delivery. `MockSmsAdapter` records the attempt. No carrier credentials are configured.
- Push delivery. `MockPushAdapter` records the attempt. No device-token provider is configured.
- Card, QPay, or bank capture. `MANUAL` records a finance-entered payment. `MOCK` simulates a provider and can be forced to decline. A provider success flag from the client is ignored.

Production must supply its own JWT secrets, CORS origins, database URL, and object-storage credentials. The development passwords in the seed are labeled `DevOnly-` and the seed refuses `NODE_ENV=production`.
