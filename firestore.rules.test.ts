/**
 * Destiny Cake & Bakery V6 — Security Rules Verification Harness (Dirty Dozen Suite)
 * Documents the 12 adversarial payloads that must fail with PERMISSION_DENIED
 * against `firestore.rules`.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  actor: 'anonymous' | 'unverified' | 'kasir' | 'dapur' | 'owner';
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated read on orders',
    actor: 'anonymous',
    operation: 'list',
    path: '/workspaces/destiny-main/orders',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified Google email cannot write sales',
    actor: 'unverified',
    operation: 'create',
    path: '/workspaces/destiny-main/sales/sale-1',
    payload: { id: 'sale-1', total: 50000 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Kasir cannot self-escalate role to owner',
    actor: 'kasir',
    operation: 'update',
    path: '/workspaces/destiny-main/members/kasir-uid',
    payload: { role: 'owner' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Dapur blocked from reading sales revenue',
    actor: 'dapur',
    operation: 'list',
    path: '/workspaces/destiny-main/sales',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Dapur blocked from reading owner expenses',
    actor: 'dapur',
    operation: 'list',
    path: '/workspaces/destiny-main/expenses',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Kasir blocked from reading or creating owner expenses',
    actor: 'kasir',
    operation: 'create',
    path: '/workspaces/destiny-main/expenses/exp-1',
    payload: { id: 'exp-1', total: 100000 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Dapur blocked from reading customer PII',
    actor: 'dapur',
    operation: 'get',
    path: '/workspaces/destiny-main/customers/cust-1',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Dapur cannot tamper order total or DP',
    actor: 'dapur',
    operation: 'update',
    path: '/workspaces/destiny-main/orders/ord-1',
    payload: { total: 0, dp: 0 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Kasir cannot reopen a closed cash shift',
    actor: 'kasir',
    operation: 'update',
    path: '/workspaces/destiny-main/shifts/shift-closed-1',
    payload: { status: 'open', countedCash: 999999 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Shadow field injection rejected on product create',
    actor: 'owner',
    operation: 'create',
    path: '/workspaces/destiny-main/products/prod-1',
    payload: { id: 'prod-1', name: 'Cake', isVerified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'ID poisoning & oversized payload rejected',
    actor: 'owner',
    operation: 'create',
    path: '/workspaces/destiny-main/products/' + 'a'.repeat(250),
    payload: { id: '../bad', name: 'Cake' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Client-forged createdAt timestamp rejected',
    actor: 'owner',
    operation: 'create',
    path: '/workspaces/destiny-main/sales/sale-forge',
    payload: { id: 'sale-forge', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
];
