# Apéjo Billing Workspace — Security Specification (Phase 0)

## 1. Data Invariants
1. A `UserProfile` document at `/users/{userId}` can only be created or read by its owner (`request.auth.uid == userId`) or an authorized admin, and non-admin users cannot self-assign `role: "admin"`.
2. A `BusinessSettings` document at `/users/{userId}/settings/{settingId}` requires the parent `/users/{userId}` document to exist, `ownerId == request.auth.uid`, and `email_verified == true`.
3. A `BillingDocument` at `/documents/{documentId}` must bind `ownerId == request.auth.uid` on create, keep `ownerId` and `createdAt` immutable on update, and enforce `status` terminal locking once `"voided"` (except by admin).
4. All `createdAt` and `updatedAt` timestamps must equal `request.time` (no client-forged timestamps).
5. All document IDs (`userId`, `settingId`, `documentId`) must pass `^[a-zA-Z0-9_\-]+$` with max length 128.
6. All `lineItems` arrays are strictly bounded (`1 <= size <= 20`) with explicit schema checks on elements.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Identity Spoofing on Document Create**: `ownerId: "victim-uid"` when `request.auth.uid == "attacker-uid"`.
2. **Self-Assigned Admin Role**: Creating `/users/attacker` with `role: "admin"`.
3. **Role Escalation Update**: Updating `/users/attacker` `affectedKeys: ["role"]` to `"admin"`.
4. **Shadow Field Injection (Ghost Field)**: Creating `/documents/doc1` with extra key `isAdminApproved: true`.
5. **Email Spoof Without Verification**: Writing with `request.auth.token.email == "anuolegend1@gmail.com"` and `email_verified: false`.
6. **PII Cross-User Read**: `get(/users/victim-uid)` from another non-admin account.
7. **Unscoped List Scraping**: `list(/documents)` without filtering by `ownerId == request.auth.uid`.
8. **ID Poisoning**: Creating `/documents/${"a".repeat(200)}` or `/documents/bad$id`.
9. **Resource Exhaustion String**: Creating `/documents/doc1` with `customerName` of length 2,000 bytes (> 160 max).
10. **Forged Server Timestamp**: Creating `/documents/doc1` with `createdAt: Timestamp(2020-01-01)`.
11. **Terminal State Bypass**: Updating a `"voided"` document back to `"issued"` as a non-admin.
12. **Unbounded Line Items**: Creating `/documents/doc1` with 25 items (> 20 max) or 0 items.
