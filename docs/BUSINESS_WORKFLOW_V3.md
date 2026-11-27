# Business workflow v3

Source: the confirmed China-to-Mongolia workflow in the Phase A brief. This file restates rules that the audit found in that brief. It does not claim the current code implements them.

Labels: CONFIRMED REQUIREMENT, UNRESOLVED BUSINESS RULE.

## Company boundary

CONFIRMED REQUIREMENT. The company does not buy goods for customers. Customers buy from Taobao, Pinduoduo, 1688, or other Chinese stores. The company receives parcels at foreign warehouses (including Erenhot), hands them to a contracted carrier for customs and transport, receives them at the Ulaanbaatar main warehouse, then releases them by pickup or home delivery.

## Step 1 — Customer and cargo code

CONFIRMED REQUIREMENT.

- One permanent cargo code per customer (example `MN10001`).
- Unlimited packages may use the same code.
- The code does not change when new packages arrive.
- Customers receive the foreign warehouse address.
- Customers are not required to pre-register an online order.

UNRESOLVED BUSINESS RULE. Who assigns the code format, and may staff edit it after the first package exists?

## Step 2 — Foreign warehouse receiving

CONFIRMED REQUIREMENT.

- Scan courier barcode when present.
- Identify the cargo code.
- Create one package with a stable internal id.
- Store courier tracking number, photos, actual weight, length, width, height.
- Print a QR or barcode label.
- The package is in the receiving warehouse inventory.

Unknown customer: still create the package, mark ownership unresolved, hold it, and let authorized staff resolve it later. Damaged, prohibited, and unidentified are different exceptions.

Duplicate scan of the same physical package must not create a second receipt. Courier tracking numbers are not assumed globally unique. The internal package id is authoritative.

## Step 3 — Carrier handover

CONFIRMED REQUIREMENT.

- Draft manifest does not change stock or custody.
- Only confirmed physical handover moves custody to the carrier and removes the package from the origin warehouse.
- A package cannot be on two confirmed handovers at once.
- History of corrections stays auditable.
- Multiple foreign warehouses must be supported.
- Reuse `Shipment` if it can represent this. Do not add a second handover model until the current shipment rules are changed.

## Step 4 — Customs and transport

CONFIRMED REQUIREMENT. Track milestones and costs only. Do not build a customs declaration system. Do not assume a customs API.

Support delay, partial arrival, and exceptions. Possible fields: carrier, handover reference, dispatch, transport status, customs status, documents, carrier expenses, customs expenses, expected arrival, actual arrival.

## Step 5 — Ulaanbaatar receiving

CONFIRMED REQUIREMENT.

- Select the expected batch.
- Scan each package against the manifest.
- Record damage or discrepancy.
- Assign a storage location.
- Confirm that package's receipt.
- Reconcile when receiving stops.

Expected 100 / received 98 must list the 2 missing packages. Do not auto-mark them permanently lost. Support later receipt of a missing package, unexpected packages, duplicates, and damage.

A shipment arrival must not mark every package on the manifest as received.

## Step 6 — Final pricing in Mongolia

CONFIRMED REQUIREMENT. Charges are decided in Mongolia from configurable rules. Do not hardcode one formula as the only rule.

Factors that must be configurable: actual weight, volumetric weight, dimensions, category, minimum charge, extra services, storage, delivery.

Keep foreign measurements. If Mongolia corrects them, keep both values and an audit trail. A finalized invoice keeps its price snapshot.

## Step 7 — Payment

CONFIRMED REQUIREMENT. Customers may pay and collect a subset of packages.

Example: packages of 10,000, 15,000, and 20,000 MNT. Paying 10,000 releases only the first. The others stay in inventory. Unpaid packages are not released. The backend enforces this. Do not double-charge.

## Step 8 — Pickup or delivery

CONFIRMED REQUIREMENT.

- Warehouse pickup or home delivery.
- Recipient check, pickup code, payment check, partial release, delivery assignment, proof of handover, stock-out, completion.
- A four-digit pickup code is not a staff login.
- Pickup codes and operational approval codes are different.

## Customer tracking

CONFIRMED REQUIREMENT. Customer-facing stages are only:

1. Received at foreign warehouse
2. In transit
3. Arrived at destination warehouse or branch

Staff see location, custody, inventory, payment, and exceptions as separate facts, not one status.

Future Taobao or Pinduoduo tracking (Kuaidi100, 17TRACK) is out of scope. Keep the courier tracking number.

## Staff

CONFIRMED REQUIREMENT. Backend must enforce roles. Hiding buttons is not enough.

- SUPER_ADMIN: full access, finance reports, settings.
- WAREHOUSE_MANAGER: operations, corrections, pricing within permission, payment check, release, exceptions.
- WAREHOUSE_STAFF: receive, scan, measure, photos, allowed warehouse tasks.
- CUSTOMER: own packages, code, invoices, tracking, delivery requests. Future app. Not part of the Admin Panel MVP.

Warehouse scope is enforced on the server.
