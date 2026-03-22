const { createPaymentRepo } = require('./repository');

function parseLimit(queryLimit, fallback, max) {
  const n = Number.parseInt(String(queryLimit ?? fallback), 10);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.min(n, max);
}

function listPaymentHistory({ db, limit }) {
  const repo = createPaymentRepo(db);
  const items = repo
    .listPayments.all(limit)
    .map((row) => ({
      paymentId: row.payment_id,
      idempotencyKey: row.idempotency_key,
      amount: row.amount,
      customerId: row.customer_id,
      status: row.status,
      createdAt: row.created_at,
      processedAt: row.processed_at,
    }));
  return items;
}

function clearPaymentHistory({ db }) {
  const repo = createPaymentRepo(db);
  repo.clearAll();
}

module.exports = { parseLimit, listPaymentHistory, clearPaymentHistory };

