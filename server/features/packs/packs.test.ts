import assert from 'node:assert/strict';
import test from 'node:test';

// env.ts requires this at import; the fake client below means no query reaches a database.
process.env.BILLING_HANDOFF_SECRET ??= 'test';

test('org pack summary: confirmed enrolments only, revenue from successful pack payments, rupees', async () => {
  const { mainDbPool } = await import('../../db/main-db-pool');
  const { PacksRepository } = await import('./packs.repository');
  const { PacksService } = await import('./packs.service');

  const queries: string[] = [];
  test.mock.method(mainDbPool, 'connect', async () => ({
    query: async (text: string) => {
      queries.push(text);
      return {
        rows: [
          { id: 'p1', title: 'Web in 30 days', status: 'PUBLISHED', priceRupees: 100, createdAt: new Date('2026-12-01T00:00:00Z'), enrollments: 3, revenue: '20000' },
          { id: 'p2', title: 'Draft pack', status: 'DRAFT', priceRupees: 0, createdAt: new Date('2026-12-02T00:00:00Z'), enrollments: 0, revenue: '0' },
        ],
      };
    },
    release: () => {},
  }));

  const summary = await new PacksService(new PacksRepository()).getOrgSummary('org1');

  const sql = queries.join('\n');
  assert.match(sql, /FROM packs/, sql);
  assert.match(sql, /status NOT IN \('PENDING_PAYMENT', 'CANCELLED'\)/, 'unpaid and cancelled enrolments are not counted');
  assert.match(sql, /"packEnrollmentId"/, sql);
  assert.match(sql, /status = 'SUCCESS'/, sql);
  assert.match(sql, /"isDeleted" = false/, sql);
  assert.match(sql, /"organizationId" = \$1/, 'scoped to the org');

  assert.deepEqual(summary, {
    total: 2, live: 1, enrollments: 3, revenue: 200,
    packs: [
      { id: 'p1', title: 'Web in 30 days', status: 'PUBLISHED', priceRupees: 100, enrollments: 3, revenue: 200, createdAt: '2026-12-01T00:00:00.000Z' },
      { id: 'p2', title: 'Draft pack', status: 'DRAFT', priceRupees: 0, enrollments: 0, revenue: 0, createdAt: '2026-12-02T00:00:00.000Z' },
    ],
  });
});

test('the payments list shows a pack payment (no participant, no contest) without throwing', async () => {
  const { PaymentDetailsService } = await import('../payment-details/payment-details.service');
  const row = {
    id: 'pay1', organizationId: 'org1', organizationName: 'Acme', contestId: null, contestTitle: null,
    packEnrollmentId: '01ARZ3NDEKTSV4RRFFQ69G5FAV', packTitle: 'Web in 30 days', participantId: null, registrationRef: null, participantStatus: null,
    firstName: 'Ann', lastName: 'Lee', email: 'ann@example.com', phone: '9876543210', amount: 10000, currency: 'INR', status: 'SUCCESS',
    razorpayOrderId: 'order_1', razorpayPaymentId: 'pay_1', razorpayStatus: 'captured', failureReason: null, attempts: 1, webhookConfirmed: true, metadata: null,
    paidAt: new Date('2026-12-01T10:00:00Z'), createdAt: new Date('2026-12-01T09:59:00Z'), updatedAt: new Date('2026-12-01T10:00:00Z'),
  };
  const repo = { listPayments: async () => ({ rows: [row], total: 1 }), listOrders: async () => [] };
  const out = await new PaymentDetailsService(repo).listPayments({ page: 1, limit: 10, status: 'all' } as never);
  assert.equal(out.data.length, 1);
  assert.equal(out.data[0]!.packTitle, 'Web in 30 days');
  assert.equal(out.data[0]!.participantId, null);
  assert.equal(out.data[0]!.amount, 100);
  // The receipt a pack order carries is built from the enrolment id (backend payment.service.ts keyId).
  assert.equal(out.data[0]!.razorpayReceipts.original, 'rcpt_01ARZ3NDEKTSV4RRFFQ69G5FAV');
});

test('payments queries keep pack payments: LEFT JOIN contests, pack joined for the title', async () => {
  const { mainDbPool } = await import('../../db/main-db-pool');
  const { PaymentDetailsRepository } = await import('../payment-details/payment-details.repository');
  const { OrganizationsRepository } = await import('../organizations/organizations.repository');
  const queries: string[] = [];
  test.mock.method(mainDbPool, 'connect', async () => ({ query: async (text: string) => { queries.push(text); return { rows: [] }; }, release: () => {} }));

  await new PaymentDetailsRepository().listPayments({ page: 1, limit: 10, status: 'all' } as never).catch(() => {});
  const list = queries.join('\n');
  assert.match(list, /LEFT JOIN pack_enrollments/, list);
  assert.match(list, /LEFT JOIN packs/, list);

  queries.length = 0;
  await new OrganizationsRepository().getOrganizationPayments('org1').catch(() => {});
  const ledger = queries.join('\n');
  assert.doesNotMatch(ledger, /(?<!LEFT )JOIN contests cont/, 'an inner join on contests silently drops pack payments from the ledger');
  assert.match(ledger, /LEFT JOIN packs/, ledger);
});
