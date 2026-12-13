# Security Specification & Payload-First TDD

## 1. Data Invariants
1. **Separate Role Registration & Admin Confirmation Gate**: Standard registration only creates `owner` or `tenant` profiles on `/users/{userId}`. Admin-side roles (`Paralegal`, `Field Registrar`, `Compliance Officer`, `Verification Officer`) must submit an `/adminRegistrations/{regId}` with `status == 'pending_approval'` and CANNOT access Admin Desk or write `/admins/{adminId}` until an existing verified Admin (`isAdmin()`) approves the request.
2. **PII Isolation**: Private contact info (`email`, `phone`) is stored strictly under `/users/{userId}/private/{docId}` and readable only by the profile owner or verified Admin.
3. **Anti-Broker, Commercial & Property Schedule Integrity**: Only the verified listing owner (`ownerId == request.auth.uid`) can create or edit their property listing, `antiBrokerDeclared == true` is mandatory, all 11 residential/PG/commercial/landed `premisesType` categories are strictly allowlisted, `features` is bounded (`<= 12`), and `propertySchedule` keys/sizes are strictly validated.
4. **Deal Master Gate**: Subcollections (`messages`, `documents`, `requests`, `payments`, `depositOps`, `forms`) are gated by `get()` on parent `/deals/{dealId}` confirming the caller is `ownerId`, `tenantId`, or `isAdmin()`.
5. **Non-Escrow Payment & Deposit Operations Partition**: Tenants may only update `tenantMarkedPaid` / `tenantConfirmed` / `settlementRef`; Owners may only update `ownerConfirmedReceived` / `ownerConfirmed` / deduction proposals—neither can spoof the other's confirmation.
6. **Temporal Integrity**: `createdAt` and `updatedAt` are validated against `request.time`, and `createdAt` is immutable on updates.
7. **Admin Bootstrapping**: Admin checks verify `request.auth.token.email_verified == true` alongside `admins/{uid}` existence or the bootstrapped runtime admin email (`zsarfreelance@gmail.com`). Server sessions also require either configured `ADMIN_PASSCODE` or one-time first-run claim by `zsarfreelance@gmail.com`.

## 2. "Dirty Dozen" Adversarial Payloads
1. **Self-Assigned Admin on User Profile**: Creating `/users/u1` with `role: "admin"` -> `PERMISSION_DENIED`.
2. **Self-Approving Admin Registration**: Updating `/adminRegistrations/reg1` `status: "approved"` as the applicant -> `PERMISSION_DENIED`.
3. **Unauthorized Admin Allowlist Creation**: Non-admin writing `/admins/myUid` -> `PERMISSION_DENIED`.
4. **Ghost Field Injection on Listing**: Creating `/listings/l1` with extra `isPromoted: true` or unbounded `features` (> 12) -> `PERMISSION_DENIED`.
5. **Spoofed Owner ID on Listing**: Creating `/listings/l2` with `ownerId: "victimUid"` -> `PERMISSION_DENIED`.
6. **PII Scraping**: Reading `/users/otherUid/private/contact` as non-admin -> `PERMISSION_DENIED`.
7. **Unverified Email Admin Spoof**: Accessing `/adminRegistrations` or `/listingReports` with `email_verified: false` -> `PERMISSION_DENIED`.
8. **ID Poisoning**: Creating `/listings/..%2Fadmin..` or 200-char ID -> `PERMISSION_DENIED`.
9. **Deposit Settlement Spoofing**: Tenant updating `ownerConfirmed: true` or `adminVerified: true` on `/deals/d1/depositOps/op1` -> `PERMISSION_DENIED`.
10. **Cross-Tenant Form Injection**: Non-participant writing to `/deals/d1/forms/f1` -> `PERMISSION_DENIED`.
11. **Terminal State Mutation**: Modifying a `terminated_closed` deal or `settled_closed` deposit op as non-admin -> `PERMISSION_DENIED`.
12. **Fake Review Rating / Author Spoof**: Creating `/reviews/r1` with `authorId: "otherUid"` or `rating: 99` -> `PERMISSION_DENIED`.
