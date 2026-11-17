# API inventory

Base path: `/api/v1`. Interactive schemas: `/api/docs`.

Auth uses `Authorization: Bearer`. Routes marked idempotent require `Idempotency-Key`. Customer routes derive the customer from the session.

## Auth

| Method | Path | Access |
| --- | --- | --- |
| POST | `/auth/register` | public |
| POST | `/auth/login` | public, customer |
| POST | `/auth/staff/login` | public, staff |
| POST | `/auth/refresh` | public, refresh token |
| POST | `/auth/logout` | authenticated |
| POST | `/auth/logout/all` | authenticated |
| POST | `/auth/password/change` | authenticated |
| POST | `/auth/password/forgot` | public |
| POST | `/auth/password/reset` | public |
| GET | `/auth/me` | authenticated |

## Users, roles, customers

| Method | Path | Access |
| --- | --- | --- |
| POST | `/users` | staff write |
| GET | `/users` | staff read |
| PATCH | `/users/:id/status` | staff write |
| PUT | `/users/:id/roles` | staff write |
| PUT | `/users/:id/warehouses` | staff write |
| GET | `/roles` | roles read |
| GET | `/permissions` | roles read |
| GET | `/customers/me` | customer |
| PATCH | `/customers/me` | customer |
| GET | `/customers/me/cargo-address` | customer |
| POST | `/customers/me/addresses` | customer |
| GET | `/customers` | customers read |
| GET | `/customers/:id` | customers read |
| POST | `/customers/:id/cargo-codes` | customers write |

## Warehouses, routes, tariffs

| Method | Path | Access |
| --- | --- | --- |
| POST | `/warehouses` | warehouses write |
| GET | `/warehouses` | warehouses read |
| GET | `/warehouses/:id` | warehouses read |
| PATCH | `/warehouses/:id` | warehouses write |
| POST | `/warehouses/:id/locations` | warehouses write |
| POST | `/routes` | routes write |
| GET | `/routes` | routes read |
| POST | `/vehicles` | routes write |
| GET | `/vehicles` | routes read |
| POST | `/drivers` | routes write |
| GET | `/drivers` | routes read |
| POST | `/tariffs` | tariffs write |
| GET | `/tariffs` | tariffs read |
| GET | `/tariffs/:id` | tariffs read |
| POST | `/pricing/preview` | tariffs read |

## Packages and tracking

| Method | Path | Access |
| --- | --- | --- |
| GET | `/packages/mine` | customer |
| GET | `/packages` | packages read, warehouse scoped |
| POST | `/packages/receive` | receive, idempotent |
| GET | `/packages/:id` | owner, or packages read |
| GET | `/packages/:id/events` | owner, or packages read |
| POST | `/packages/:id/measurements` | measure |
| POST | `/packages/:id/location` | locate |
| POST | `/packages/:id/photos` | photograph |
| POST | `/packages/:id/identify` | identify |
| POST | `/packages/:id/transitions` | transition, permission checked per target status |
| POST | `/packages/:id/transfer` | transition, both warehouses |
| POST | `/packages/:id/release-otp` | release |
| POST | `/packages/:id/release` | release, idempotent |
| GET | `/tracking/:code` | public, status and city/country only |
| POST | `/scans` | lookup, receive, load, or unload permission |

`POST /scans` accepts `{ warehouseId, value, operation, identifierType?, carrier?, shipmentId? }`. `operation` is `LOOKUP`, `RECEIVE`, `LOAD`, or `UNLOAD`. `identifierType` is `BARCODE`, `QR`, `CARRIER_TRACKING`, or `CARGO_LABEL`.

## Shipments

| Method | Path | Access |
| --- | --- | --- |
| POST | `/shipments` | shipments write |
| GET | `/shipments` | shipments read |
| GET | `/shipments/:id` | shipments read |
| GET | `/shipments/:id/manifest` | shipments read |
| POST | `/shipments/:id/items` | shipments write |
| DELETE | `/shipments/:id/items/:packageId` | shipments write |
| POST | `/shipments/:id/manifest/close` | shipments write |
| POST | `/shipments/:id/manifest/reopen` | shipments write |
| POST | `/shipments/:id/dispatch` | shipments dispatch, idempotent |
| POST | `/shipments/:id/border` | shipments dispatch |
| POST | `/shipments/:id/customs` | shipments dispatch |
| POST | `/shipments/:id/arrive` | shipments dispatch |
| POST | `/shipments/:id/reconcile` | reconcile, idempotent |
| POST | `/shipments/:id/close` | shipments write |
| POST | `/shipments/:id/load` | load |
| POST | `/shipments/:id/unload` | unload |

Dispatch and adding items fail the whole request when any package is invalid, and the body lists each failure. Reconcile returns scanned, missing, unexpected, and duplicate groups.

## Invoices, payments, notifications, files, reports

| Method | Path | Access |
| --- | --- | --- |
| GET | `/invoices/mine` | customer |
| POST | `/invoices` | invoices write |
| GET | `/invoices` | invoices read |
| GET | `/invoices/:id` | owner or invoices read |
| POST | `/invoices/:id/items` | invoices write, draft only |
| POST | `/invoices/:id/finalize` | invoices write |
| POST | `/invoices/:id/void` | invoices write |
| GET | `/invoices/:id/pdf` | owner or invoices read |
| GET | `/payments/mine` | customer |
| GET | `/payments` | payments read |
| POST | `/payments` | payments write, idempotent |
| POST | `/payments/:id/refunds` | payments refund |
| GET | `/notifications/mine` | customer |
| POST | `/notifications/:id/read` | customer, own notification |
| GET | `/notifications/preferences` | customer |
| PUT | `/notifications/preferences` | customer |
| POST | `/notifications/process` | notifications read |
| POST | `/files/uploads` | files write |
| POST | `/files/:id/confirm` | files write |
| GET | `/files/:id/download-url` | files read |
| GET | `/reports/packages-received` | reports read |
| GET | `/reports/packages-by-warehouse` | reports read |
| GET | `/reports/packages-in-transit` | reports read |
| GET | `/reports/packages-ready-for-pickup` | reports read |
| GET | `/reports/shipment-discrepancies` | reports read |
| GET | `/reports/revenue` | reports read |
| GET | `/reports/outstanding-invoices` | reports read |
| GET | `/audit-logs` | audit read |
| GET | `/health` | public |
| GET | `/health/ready` | public |

`packages-received`, `shipment-discrepancies`, and `revenue` accept `from` and `to` dates. `packages-received` and `packages-ready-for-pickup` also accept `warehouseId`.

## Release body

`POST /packages/:id/release`

```json
{
  "warehouseId": "uuid",
  "verificationMethod": "CARGO_CODE",
  "verificationReference": "CARGO-DEVANU01"
}
```

`verificationMethod` is `CARGO_CODE`, `PHONE_OTP`, `ID_DOCUMENT`, or `STAFF_CONFIRMATION`. `CARGO_CODE` must match an active code for the package customer. `PHONE_OTP` matches the code from `POST /packages/:id/release-otp`. The other methods require a reference of at least four characters. The warehouse must be the package's current warehouse. With `REQUIRE_PAYMENT_BEFORE_RELEASE=true`, a non-void invoice must exist and every such invoice must have an outstanding balance of zero.
