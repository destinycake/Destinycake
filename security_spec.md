# Destiny Cake & Bakery V7 AI — Firestore Security Specification

## 1. Data Invariants
1. **Workspace Membership Master Gate**: All subcollections under `/workspaces/{workspaceId}` strictly require an active `/workspaces/{workspaceId}/members/{request.auth.uid}` document with `active == true` and either a verified Google Owner/Admin account (`request.auth.token.email_verified == true`) or an Owner-provisioned Staff ID+Password account (`sign_in_provider == 'password'` matching `@staff.destiny.app`). Only verified Google accounts can create workspaces or bootstrap admin.
2. **RBAC Role Separation**:
   - `owner`: Full management of workspace profile, team members/invites, products, ingredients, orders, sales, expenses, customers, and cash shifts.
   - `kasir`: Access to POS sales (`sales`), customer orders (`orders` read/create/update), CRM (`customers` read/create/update), cash shifts (`shifts` read/create/update when open), and stock deduction (`products`/`ingredients` `['stock', 'updatedAt']` only). Blocked from `expenses`, deleting historical `sales`/`orders`/`customers`, editing product HPP/prices, and altering `members`/`invites`/`workspaces`.
   - `dapur`: Access to `orders` (read + status-only update `['status', 'updatedAt']` excluding setting `Selesai` directly or altering price/DP), `products` (read + stock-only update `['stock', 'updatedAt']`), and `ingredients` (read/create/update stock). Strictly blocked from reading or writing `sales`, `expenses`, `customers`, `shifts`, `invites`, or listing staff `members`.
3. **PII Isolation**:
   - `members` (staff emails) and `invites` (invited emails) can only be listed by `owner`. Self-read is limited to the owning user (`request.auth.uid == memberUid` or verified matching email on `get` for `invites`).
   - `customers` (customer phone/address) can only be read by `owner` or `kasir`, never `dapur`.
   - `reviews` (customer feedback, optional phone number): public unauthenticated clients may strictly `create` validated records (`status == 'Baru'`, `source == 'public'`, empty `staffNote`, `rating` int 1–5, bounded strings, `createdAt == request.time`, existing workspace only) and may never `get`, `list`, `update`, or `delete`. Read/triage (`status`/`staffNote`) is limited to `owner` and `kasir`; `delete` is `owner`-only. `dapur` is blocked.
4. **Immutability & Temporal Integrity**:
   - `createdAt` must equal `request.time` on `create` and never change on `update`.
   - `updatedAt` must equal `request.time` on every `create` and `update`.
   - Closed `shifts` (`status == 'closed'`) cannot be modified by `kasir` (terminal state lock; only `owner` override allowed).
5. **Document & Array Boundaries**:
   - Every document ID path variable matches `^[a-zA-Z0-9_\-]+$` with length <= 128.
   - Every string validates `.size() <= maxLength` matching `firebase-blueprint.json`.
   - Compressed base64 images (`logo`, `image`, `referenceImage`) are bounded strictly (`<= 200000` chars) to protect the 1 MiB limit.
   - Bounded arrays: `product.recipe.size() <= 40` and `sale.items.size() <= 50`.

## 2. The "Dirty Dozen" Attack Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Read**: Read `/workspaces/destiny-main/orders` without `request.auth`.
2. **Unverified Email Write**: Attempt write with `request.auth.token.email_verified == false`.
3. **Role Self-Escalation (Member)**: `kasir` tries to `update` `/workspaces/destiny-main/members/{uid}` changing `role` from `'kasir'` to `'owner'`.
4. **Dapur Reading Financial Sales**: Authenticated `dapur` member runs `list` or `get` on `/workspaces/destiny-main/sales`.
5. **Dapur Reading Owner Expenses**: Authenticated `dapur` member reads `/workspaces/destiny-main/expenses`.
6. **Kasir Reading/Writing Owner Expenses**: Authenticated `kasir` member creates or reads `/workspaces/destiny-main/expenses/{id}`.
7. **Dapur Reading Customer PII**: Authenticated `dapur` member reads `/workspaces/destiny-main/customers/{id}`.
8. **Dapur Tampering Order Total**: Authenticated `dapur` updates `/workspaces/destiny-main/orders/{id}` modifying `total` or `dp`.
9. **Kasir Reopening Closed Cash Shift**: Authenticated `kasir` updates `/workspaces/destiny-main/shifts/{id}` where existing `status == 'closed'`.
10. **Shadow Field Injection**: Authenticated `owner` creates a product with extra ghost field `isVerified: true`.
11. **Oversized Image / ID Poisoning**: Creating a document with `productId` containing 500 characters or invalid characters (`../bad`), or image > 200000 chars.
12. **Client Timestamp Forgery**: Creating a `sale` or `shift` with fake `createdAt` or `updatedAt` not equal to `request.time`.
13. **Public Review Escalation or Read**: Unauthenticated client reading `/workspaces/destiny-main/reviews`, creating a review with `status: 'Ditindaklanjuti'` or non-empty `staffNote`, or targeting a nonexistent workspace.
