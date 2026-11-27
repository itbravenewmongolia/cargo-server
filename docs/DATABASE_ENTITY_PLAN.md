# Database entity plan

No schema was edited. This is a target shape for a later approved change. Names are proposals, not existing files.

Labels: EXISTING IMPLEMENTATION, MISSING IMPLEMENTATION, RECOMMENDATION, UNRESOLVED BUSINESS RULE.

## Keep and use as they are today

| Entity | Table today | Role |
| --- | --- | --- |
| Admin, Role, Permission | `admins`, `roles`, `permissions` | Staff login and flags |
| Customer | `customers` | Person plus `cargoCode` |
| Warehouse | `warehouses` | `type` is `ORIGIN`, `DESTINATION`, or `HUB` |
| Route, Tariff | `routes`, `tariffs` | Lane and price rule |
| Package | `packages` | The physical parcel's current row |
| Shipment | `shipments` | Batch between two warehouses. `packageIds` is a string array |
| Invoice, Payment | `invoices`, `payments` | Invoice `lines` is JSON. `packageIds` is denormalized |
| Notification, Setting, Image, LastCode | matching tables | Settings, codes, optional R2 metadata |

## Gaps against workflow v3

MISSING IMPLEMENTATION.

| Proposed entity | Why | Notes |
| --- | --- | --- |
| InventoryMovement | Append-only stock and custody events | Today only `currentWarehouse` and `status` are overwritten |
| Carrier | Contracted logistics company | Not the same as Warehouse |
| ShipmentPackage | One row per package on a manifest, with scan result | Today a string array cannot store received/missing/unexpected per package |
| PackageMeasurement | Original and corrected weight and dimensions | Today one set of columns is overwritten |
| PackagePhoto | Link `images.id` to a package and a stage | `images` has no package id |
| StorageLocation | Bin or shelf at a warehouse | No column |
| Exception | Unidentified, damaged, missing, prohibited, unexpected | Today these are package status strings |
| PaymentAllocation | Amount of a payment applied to one package | Today a payment applies to a whole invoice |
| PickupRelease / DeliveryJob | Who took the goods, code, proof | No table |
| AuditEvent | Who changed which field, before and after | Only `createdBy` and `deletedBy` |

RECOMMENDATION. Do not add these tables until Phase C is approved. When approved, add them through the existing Prisma schema only if the decision is to keep Prisma for the local MVP. If the decision is to leave Prisma frozen, stop and ask before any migration.

## Package facts that must stay separate

CONFIRMED REQUIREMENT says these are different:

- Identity: `packages.id` and `packages.code` (stable).
- Inventory: in a warehouse, with the carrier, or released. Needs a movement, not only `status`.
- Location: warehouse id plus optional bin.
- Custody: warehouse staff vs carrier vs customer.
- Payment: invoice lines and allocations.
- Exception: its own row, not `status = DAMAGED`.

EXISTING IMPLEMENTATION folds the first four into `Package.status` plus `currentWarehouse`. `src/constant/CARGO.ts` lists `RECEIVED_AT_ORIGIN`, `IN_TRANSIT`, `ARRIVED_AT_DESTINATION`, `DELIVERED`, `DAMAGED`, `MISSING`, and others on one enum.

## Customer cargo code

EXISTING IMPLEMENTATION. `customers.cargoCode` is a required string. Partial unique index `customers_cargo_code_active_key` in the migration SQL applies where `deletedAt` is null. Staff send the code in `POST /admin/customers`. Nothing generates `MN10001` automatically.

UNRESOLVED BUSINESS RULE. Is the code editable, and is the sequence owned by the system or by the warehouse?

## Invoice snapshot

EXISTING IMPLEMENTATION. `invoices.lines` JSON stores package id, description, freight, and fees at create time (`src/router/admin/invoice/create.ts`). That part matches "finalized invoices keep a snapshot." It does not know which packages were selected for a partial pickup.

## Compatibility

Existing rows have no movement history. A later movement table can start empty and treat current `status` and `currentWarehouse` as the opening balance. Do not rewrite old rows during the audit.

Float money columns should stay until a decimal migration is approved. New code should not add more money fields as binary floats if a decimal column is approved later.
