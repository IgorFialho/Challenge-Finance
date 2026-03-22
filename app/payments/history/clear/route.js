const { createLogger } = require('../../../../src/logger');
const { getDb } = require('../../../../src/next/db-singleton');
const { clearPaymentHistory } = require('../../../../src/payments/history');

const logger = createLogger();

async function POST() {
  const db = getDb();
  clearPaymentHistory({ db });
  logger.warn({ msg: 'History cleared (Next)' });

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}

module.exports = {
  runtime: 'nodejs',
  dynamic: 'force-dynamic',
  POST,
};

