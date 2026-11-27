# Test plan

No new tests were written or executed for this audit. Status for every v3 scenario is **Not run**.

`scripts/admin-flow.ts` exists. It logs in, expects two seeded warehouses, creates one customer and one package, checks a volumetric quote, dispatches a shipment, invoices, pays, and reads the dashboard. It was not executed during this audit. It does not cover partial receive or partial release. It truncates its target database. Do not point it at data you need to keep.

Jest scripts in `package.json` (`test`, `test:e2e`) point at `test/jest-unit.json` and `test/jest-e2e.json` from the old Nest layout. They are not evidence that the Express admin API passes.

## How to run later

RECOMMENDATION, not installed in this phase.

- API: Jest + Supertest against a disposable PGlite directory or a dedicated `cargo_test` database. Never the developer's `.data/pglite` if it holds manual data.
- UI: Playwright against `cargo-admin` on port 3001 with the API on port 3000.
- Restart test (TC21): stop the API, start it again, read the same package id.

Current storage can run these tests. It cannot prove row-lock or multi-statement atomicity (see `EXISTING_STORAGE_ANALYSIS.md`). Mark those assertions as limited.

## Scenario catalog

| ID | Preconditions | Input | Expected API result | Expected data | Admin UI | Storage limit | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| TC01 | Admin token, no customer `MN10001` | POST customer with that code | 200, `cargoCode` MN10001 | One customer row | Customers list shows the code | None | Not run |
| TC02 | Erenhot warehouse id, customer id | Receive 2 kg package | 200, stable package id, status in Erenhot stock | One package, current warehouse Erenhot | Receiving screen shows it | Receive API missing | Not run |
| TC03 | Package from TC02 | Photos and measurements | 200 | Photo rows and measurement row linked to package | Package details shows both | Photo link and measurement history missing | Not run |
| TC04 | Same scan repeated | Same internal id or same receive key | Second call does not create a row | Count stays 1 | UI says already received | No idempotency key | Not run |
| TC05 | No matching cargo code | Receive without customer | 200, unresolved owner, hold location | Package plus unidentified exception | Exception queue | Customer is required today | Not run |
| TC06 | Three packages in Erenhot | Draft handover | 200, shipment `DRAFT` | Package warehouse and status unchanged | Draft manifest | Create currently rewrites package status | Not run |
| TC07 | Draft from TC06 | Confirm handover | 200 | Origin stock no longer lists them. Custody is the carrier | Handover confirmed | No carrier, no movement row | Not run |
| TC08 | Package already confirmed on a handover | Second confirm | 409 or 400 | Still one custody | Error shown | Only a shipment id check exists | Not run |
| TC09 | Carrier holds PKG-A | UB scans PKG-A | 200 | UB stock contains A only | Scan list | Arrival updates every package | Not run |
| TC10 | Manifest of 3, scan 2 | Reconcile partial | 200 with received 2, missing 1 | Missing package still traceable | Reconciliation page | No reconcile endpoint | Not run |
| TC11 | Same as TC10 | Read missing list | The unscanned id is returned | Not marked permanently lost | Named on screen | Not run |
| TC12 | Scan an id not on the manifest | Unexpected flag | Package not silently added as received | Shown as unexpected | Not run |
| TC13 | Scan with damage flag | Damaged exception, distinct from unidentified | Both records exist | Damage visible | Status enum only | Not run |
| TC14 | A and B received at UB | Price with the tariff | Charges stored, foreign weight kept | Price panel | Create prices immediately | Not run |
| TC15 | Priced A and B | Create invoice | Snapshot lines | Invoice screen | Endpoint exists, not retested here | Not run |
| TC16 | Invoice for A | Payment of A's amount | Outstanding for A is 0. No second payment of the same amount without a new intent | Payments screen | No allocation row | Not run |
| TC17 | A paid, B unpaid, both at UB | Release A | A stock-out. B remains | Pickup screen | Release is status `DELIVERED` on the package | Not run |
| TC18 | B unpaid | Release B | 400, B unchanged | Error shown | Only if setting is on and invoice outstanding is checked | Not run |
| TC19 | Staff limited to Erenhot | Read or write UB | 403 | No UB mutation | Button hidden is not the assertion | Warehouse check is partial | Not run |
| TC20 | Any mutation above | GET audit | Events for receive, handover, scan, pay, release | Audit page | No audit table | Not run |
| TC21 | Package id from TC02 | Restart API, GET package | Same id and code | Still on details page | PGlite directory must be the same `.data/pglite` | Not run |
| TC22 | Two parallel receives | Same new package | One row | UI shows one | No transaction or idempotency | Not run. Cannot claim safety |
| TC23 | Kill process mid handover | Restart and read | Document the actual mixed state. Do not expect automatic rollback | — | Store has no multi-row transaction | Not run |
| TC24 | Package at warehouse A | Transfer to B if a transfer API exists | — | — | No transfer API separate from shipment | Not run. Blocked on product decision |

## First end-to-end script (not executed)

Customer `MN10001`. Warehouses Erenhot and Ulaanbaatar Main. Carrier Test Logistics LLC. Packages 2 kg, 3 kg, 5 kg.

| Step | Action | Pass condition | Status |
| --- | --- | --- | --- |
| 1 | Create customer | Code MN10001 | Not run |
| 2 | Receive three packages at Erenhot | Three ids | Not run |
| 3 | Photos and measurements stored | Linked to each id | Not run |
| 4 | Erenhot inventory lists all three | No other warehouse | Not run |
| 5 | Draft handover | Stock unchanged | Not run |
| 6 | Confirm handover | — | Not run |
| 7 | Erenhot inventory empty of these three | — | Not run |
| 8 | Custodian is Test Logistics LLC | — | Not run |
| 9 | UB receives A and B only | — | Not run |
| 10 | Reconcile partial batch | — | Not run |
| 11 | C remains missing and traceable, not lost forever | — | Not run |
| 12 | Price A and B in Mongolia | Foreign weights still stored | Not run |
| 13 | Invoices created | Snapshot matches the price | Not run |
| 14 | Pay A only | — | Not run |
| 15 | Release A | — | Not run |
| 16 | B still in UB inventory | — | Not run |
| 17 | C still in carrier custody | — | Not run |
| 18 | Audit lists movements and the payment | — | Not run |

This script is the acceptance test for Phase C. It is not possible on the current API without the gaps in `API_GAP_ANALYSIS.md`.
