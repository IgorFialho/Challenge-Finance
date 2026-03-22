const { createLogger } = require('../../src/logger');
const { getDb } = require('../../src/next/db-singleton');
const { processPayment } = require('../../src/payments/process-payment');

const logger = createLogger();

async function POST(req) {
  const db = getDb();
  const idempotencyKey = req.headers.get('idempotency-key') || req.headers.get('Idempotency-Key');
  let payload = null;
  try {
    payload = await req.json();
  } catch (_) {
    payload = null;
  }

  const amount = payload?.amount;
  const customerId = payload?.customerId;

  const result = await processPayment({ db, logger, amount, customerId, idempotencyKey });
  return new Response(JSON.stringify(result.body), {
    status: result.statusCode,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}

module.exports = {
  runtime: 'nodejs',
  dynamic: 'force-dynamic',
  POST,
};

