# API gap analysis

Base path: `/admin` (`src/router/index.ts`, `src/router/admin/index.ts`). Auth header or cookie required except login. Responses are JSON objects, usually HTTP 200 for success. Errors use `message`.

Labels: EXISTING IMPLEMENTATION, MISSING IMPLEMENTATION, CONFIRMED REQUIREMENT.

## Existing endpoints

| Method and path | File | Behavior today |
| --- | --- | --- |
| POST `/admin/auth/login` | `src/router/admin/auth/login.ts` | Email and password, returns `accessToken` and `sessionScope` |
| GET `/admin/auth/me` | `src/router/admin/auth/me.ts` | Admin fields plus permission flags |
| POST `/admin/auth/logout` | `src/router/admin/auth/logout.ts` | Clears cookie |
| POST `/admin/auth/change-password` | `src/router/admin/auth/change-password.ts` | Changes password |
| GET `/admin/dashboard` | `src/router/admin/dashboard/index.ts` | Counts, revenue, outstanding, alerts |
| CRUD `/admin/customers` | `src/router/admin/customer/*` | Create requires `cargoCode`. Select and list exist |
| CRUD `/admin/packages` | `src/router/admin/package/*` | Create prices immediately and sets `RECEIVED_AT_ORIGIN` |
| CRUD `/admin/shipments` | `src/router/admin/shipment/*` | Create is `DRAFT` but still rewrites package status |
| CRUD `/admin/warehouses` | `src/router/admin/warehouse/*` | Code, type, city |
| CRUD `/admin/routes` | `src/router/admin/route/*` | Origin and destination warehouse |
| CRUD `/admin/tariffs` | `src/router/admin/tariff/*` | Price per kg, divisor, basis, extra fees |
| CRUD `/admin/invoices` | `src/router/admin/invoice/*` | One invoice for many packages of one customer |
| POST/GET/DELETE `/admin/payments` | `src/router/admin/payment/*` | No update. Amount cannot exceed outstanding |
| CRUD `/admin/staff`, `/admin/roles` | staff and role routers | Role permissions via `src/router/admin/role/sync.ts` |
| `/admin/notifications`, `/admin/settings` | matching routers | In-app rows. SMS and push only if settings flags are on |
| POST `/admin/images/upload` | `src/utils/image-router.ts` | R2 upload. Not tied to a package |

Customer router `src/router/customer/index.ts` has no routes.

## Gaps

MISSING IMPLEMENTATION. None of these routes exist:

| Needed by | Proposed endpoint (not implemented) | Why current API is not enough |
| --- | --- | --- |
| Foreign receive | `POST /admin/packages/receive` | Create requires a customer UUID, prices immediately, and has no photo list or label payload |
| Unknown parcel | same, with `customer: null` | `customer` is required in `package/create.ts` and in the Prisma schema (`String`, not optional) |
| Idempotent scan | receive keyed by internal id | No idempotency key. A second POST creates another package |
| Draft handover | `POST /admin/shipments` with a `confirm` flag | Create always calls `syncShipmentPackages`, which sets `READY_FOR_DISPATCH` |
| Confirm handover | `POST /admin/shipments/:id/confirm-handover` | Status `DISPATCHED` also sets every package `IN_TRANSIT` and leaves `currentWarehouse` at origin (`cargo-links.ts`) |
| Carrier | `CRUD /admin/carriers` | No model |
| UB scan | `POST /admin/shipments/:id/receive-package` | No per-package receipt |
| Reconcile | `POST /admin/shipments/:id/reconcile` | `ARRIVED` marks all packages arrived |
| Re-measure | `POST /admin/packages/:id/measurements` | `package/update.ts` overwrites dimensions with no history |
| Price in Mongolia | `POST /admin/packages/:id/price` | Price is frozen at create from the active tariff |
| Partial pay and release | `POST /admin/releases` | `assertReleaseAllowed` checks the whole invoice outstanding and is off unless the setting is true |
| Pickup code | `POST /admin/pickups` | No code, no recipient, no proof |
| Exceptions | `CRUD /admin/exceptions` | Status strings only |
| Audit | `GET /admin/audit` | No audit rows |

## Behavior that conflicts with confirmed rules

CONFIRMED REQUIREMENT vs EXISTING IMPLEMENTATION:

1. Draft must not move stock. `shipment/create.ts` lines 41–43 call `syncShipmentPackages` while status is `DRAFT`. For a draft, `packageStatusForShipment` returns `READY_FOR_DISPATCH` and `currentWarehouse` stays the origin. Status still changes.
2. Destination receipt is per package. `syncShipmentPackages` sets every non-delivered package on the id list to the same status.
3. Unpaid release. `assertReleaseAllowed` (`src/utils/cargo-links.ts`) returns immediately when `settings.requirePaymentBeforeRelease` is false. Schema default is false (`prisma/schema.prisma` model `Setting`).
4. One invoice outstanding blocks release of a package even if that invoice also contains unpaid sibling lines. Partial pickup of one paid line is not represented.

## Authorization gaps

EXISTING IMPLEMENTATION. `requirePermission` checks flags on the role. Warehouse checks exist on package create and shipment create (`assertWarehouseAccess`). They are not a full policy on every read. There is no customer token.

MISSING IMPLEMENTATION. Named roles from the brief are not seeded. A super admin boolean is the only built-in role (`src/initialize/admin.ts`).
