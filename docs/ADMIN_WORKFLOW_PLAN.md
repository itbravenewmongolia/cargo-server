# Admin workflow plan

Admin app: `../cargo-admin`. Stack: Next.js 16, React 19, Ant Design, Redux. No pages were changed in this audit.

## Existing screens

EXISTING IMPLEMENTATION. Routes under `src/app/(private)/`:

| Screen | File | API |
| --- | --- | --- |
| Login | `src/app/(auth)/login/page.tsx`, `src/components/auth/login-form.tsx` | `POST /admin/auth/login`, then `GET /admin/auth/me` |
| Dashboard | `dashboard/page.tsx` | `GET /admin/dashboard` |
| Customers | `customers/page.tsx` | `customerApi` |
| Packages | `packages/page.tsx`, `packages/[id]/page.tsx` | `packageApi` |
| Shipments | `shipments/page.tsx`, `shipments/[id]/page.tsx` | `shipmentApi` |
| Warehouses, routes, tariffs | matching pages | resource helpers |
| Invoices, payments | matching pages | resource helpers |
| Staff, roles, notifications, settings | matching pages | resource helpers |

List and forms are the shared `src/components/crud/crud-page.tsx`. Package create fields are customer, warehouses, weight, dimensions, tracking, description (`packages/page.tsx`). There is no camera, barcode, or label button.

Navigation: `src/config/nav.ts`. Permission flags hide buttons via `src/components/permission/permission-button.tsx` and `src/hooks/use-access.ts`. The backend still has to enforce the same rules.

Proxy: `next.config.js` rewrites `/admin/:path*` to `NEXT_PUBLIC_API_HOST`. If the API is down, the UI shows a connection error (`src/providers/auth-gate.tsx`).

## Screens the workflow still needs

MISSING IMPLEMENTATION. Reuse `CrudPage` only for simple registers. Receiving and reconciliation need their own pages because they are scans, not generic CRUD.

| # | Screen | Reuse | New behavior |
| --- | --- | --- | --- |
| 1 | Dashboard | KEEP current page | Later show open exceptions and unreceived packages |
| 2 | Customers | KEEP | Show permanent cargo code. Block silent code changes once packages exist (rule not decided) |
| 3 | Warehouses | KEEP | Mark Erenhot as `ORIGIN`, UB main as `DESTINATION` |
| 4 | Foreign receiving | new page | Cargo code lookup, tracking, weight, dimensions, photos, label, unknown-customer hold |
| 5 | Package details | EXTEND `[id]/page.tsx` | Measurements history, photos, movements, payment, exception. Do not show one status as the whole story |
| 6 | Carrier handover | EXTEND shipment pages | Pick carrier, draft manifest, confirm handover as a separate action |
| 7 | Incoming shipments | EXTEND shipment list | Filter dispatched batches expected at this warehouse |
| 8 | Destination receiving | new page | Scan against the selected batch |
| 9 | Reconciliation | new page | Expected, received, missing, unexpected, damaged |
| 10 | Tariffs | KEEP | Used when Mongolia prices a package, not only at foreign create |
| 11 | Invoices | EXTEND | Build lines from priced packages the user selects |
| 12 | Payments | EXTEND | Allocate to selected packages |
| 13 | Pickup and delivery | new page | Payment check, release one package, pickup code, delivery task |
| 14 | Exceptions | new page | Unidentified, damaged, missing, prohibited as separate types |
| 15 | Staff and permissions | KEEP | Seed or document the three staff roles. Customer role is not an admin screen |
| 16 | Audit history | new page | Read-only list. Backend must store events first |

## Local MVP path through the UI

After an approved Phase C, a tester should do this without a Flutter app:

1. Login as super admin.
2. Confirm Erenhot and Ulaanbaatar warehouses, one route, one tariff, one carrier.
3. Create customer `MN10001`.
4. Receive PKG-A, PKG-B, PKG-C at Erenhot.
5. Draft a handover, then confirm it.
6. At UB, scan A and B only, then reconcile.
7. Price A and B, invoice them, pay A only, release A.
8. See B still in UB stock and C still with the carrier.

That path cannot be clicked through today. The package form would price on create, and saving a shipment would move all selected packages together.

## Frontend tests

No Playwright or React test files exist under `cargo-admin`. Do not add them until Phase C tests are approved.
