# Implementation plan

Phase A proposal. Do not start Phase C until this order is approved.

## Already works

- Admin login, staff permissions flags, warehouse id list on the admin.
- Customer, warehouse, route, tariff, package, shipment, invoice, payment, notification, and settings CRUD.
- A tariff quote (actual, volumetric, or greater of) and an invoice snapshot of that quote.
- Payment that refuses an amount above invoice outstanding.
- Optional block on `DELIVERED` when the latest invoice still has a balance.
- Local API boot through PGlite on port 5433, Admin Panel on port 3001 proxying `/admin`.

## Missing for the confirmed workflow

- Draft handover that does not change package status.
- Confirmed handover that records a carrier custodian and an append-only movement.
- Per-package UB scan and reconciliation (received, missing, unexpected, damaged).
- Unknown-customer package and distinct exception types.
- Measurement history and package photos.
- Pricing after arrival in Mongolia, without losing the foreign measurement.
- Pay and release one package while others stay in stock.
- Pickup code versus staff login.
- Audit events.
- Customer-facing three-stage tracking (no customer API yet).

## Simplify

- Treat `docs/ARCHITECTURE.md`, `docs/API.md`, and `docs/STATUS.md` as historical Nest notes. Do not follow them for new work.
- Stop using one `Package.status` as custody, inventory, payment, and exception. Keep the column until movements exist, then derive a customer-facing stage from movements.
- Leave Nest packages in `package.json` until a cleanup is approved. They are unused by `src/index.ts`.

## Do not change yet

- Do not remove Prisma or PGlite in the MVP. They are the current local database.
- Do not install TypeORM, Drizzle, Kysely, or a second Prisma workflow.
- Do not point `docker-compose.yml` Postgres at port 5432 unless someone asks to switch off PGlite.
- Do not delete Room, OTP, or QPay files in the audit.
- Do not reset `.data/pglite`.

## Local storage and tests

PGlite persists in `.data/pglite` across restarts. Tests must use another directory or database. The query wrapper does not wrap multi-row work in a transaction, so TC22 and TC23 can document races. They cannot prove atomic inventory.

## Order after approval

1. Customer cargo code rules (generate or lock the code). No new tables.
2. Split draft vs confirm on the existing shipment routes so draft does not rewrite packages. Adjust `syncShipmentPackages` in `src/utils/cargo-links.ts`.
3. Add an append-only movement write beside package updates. One function, called by receive and handover.
4. Add carrier as data used by shipment confirm.
5. Per-package destination receive and reconciliation.
6. Measurement history and photo links. Local files if R2 is not configured.
7. Price command used in Mongolia. Stop pricing inside the first receive once this exists.
8. Invoice lines chosen per package, payment allocation, release of paid packages only. Turn the release check on for that command.
9. Pickup and delivery records.
10. Audit rows and the scripted E2E in `TEST_PLAN.md`, then Jest and Playwright if approved.

Each step should keep the Admin Panel able to log in. Add the screen in the same step as the API it calls.

## Risks

| Risk | Why |
| --- | --- |
| Draft shipments already in the database have packages in `READY_FOR_DISPATCH` | Changing `syncShipmentPackages` does not rewrite history |
| Float money | Totals can drift by fractions of a unit |
| No foreign keys | A bad id can be stored |
| Partial unique indexes live only in SQL | A future Prisma diff may want to drop them |
| `requirePaymentBeforeRelease` defaults to false | Current `DELIVERED` updates do not require payment |
| One PGlite connection | Two admin browsers can block each other locally |

## Unresolved decisions

- Who issues `MN10001`, and can it change later?
- Is prohibited cargo a status, an exception, or both?
- Where are photos stored for the MVP if R2 keys are empty: local disk, or block photo upload?
- Should existing shipment status values stay, with new fields beside them?
- Is Prisma allowed to stay for the local MVP, or must new work avoid further Prisma migrations?

## Traceability

| Requirement | Existing code | Proposed service | Entity | API | Admin | Test |
| --- | --- | --- | --- | --- | --- | --- |
| Permanent cargo code | `customer/create.ts` | keep create, add code policy | `customers.cargoCode` | POST `/admin/customers` | Customers | TC01 |
| Foreign receive | `package/create.ts` prices immediately | receive function | `packages` plus movement | POST receive | Foreign receiving | TC02 |
| Photos and measurements | weight columns only, R2 image unlinked | measurement and photo writes | new rows | POST measurements, POST photos | Package details | TC03 |
| No duplicate receipt | none | idempotency key on receive | package id | same receive | same | TC04 |
| Unknown customer | customer required | nullable customer plus exception | package, exception | receive | Exceptions | TC05 |
| Draft handover | `shipment/create.ts` rewrites status | stop rewrite when `DRAFT` | `shipments` | POST `/admin/shipments` | Handover | TC06 |
| Confirm handover | status `DISPATCHED` | confirm action plus movement | shipment, carrier, movement | POST confirm | Handover | TC07 TC08 |
| UB scan | bulk status in `cargo-links.ts` | scan one package | shipment package row | POST receive-package | Destination receiving | TC09 |
| Reconcile | none | reconcile function | shipment package rows | POST reconcile | Reconciliation | TC10 TC11 TC12 |
| Damage | status `DAMAGED` | exception type | exception | POST exception | Exceptions | TC13 |
| Mongolia price | quote at create `quote-cargo.ts` | price command, keep foreign numbers | measurement, package price snapshot | POST price | Tariffs and package | TC14 |
| Invoice | `invoice/create.ts` | keep, select priced packages | `invoices` | POST `/admin/invoices` | Invoices | TC15 |
| Payment | `payment/create.ts` | allocation per package | `payments` | POST `/admin/payments` | Payments | TC16 |
| Partial release | `assertReleaseAllowed` | release one package | release row, movement | POST release | Pickup | TC17 TC18 |
| Warehouse scope | `warehouse-access.ts` | extend to every command | `admins.warehouseIds` | existing auth | all warehouse screens | TC19 |
| Audit | createdBy only | write event in the same function as the change | audit event | GET `/admin/audit` | Audit | TC20 |
| Restart | `.data/pglite` | no code | same rows | GET package | details page | TC21 |
| Concurrency | no transaction | document only until Postgres | — | — | — | TC22 TC23 |
| Warehouse transfer | only via shipment | no extra model unless shipment cannot express it | shipment | — | — | TC24 blocked |
