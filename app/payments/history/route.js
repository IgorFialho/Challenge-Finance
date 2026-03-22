const { createLogger } = require('../../../src/logger');
const { getDb } = require('../../../src/next/db-singleton');
const { listPaymentHistory, parseLimit } = require('../../../src/payments/history');

const logger = createLogger();

async function GET(req) {
  const db = getDb();
  const url = new URL(req.url);
  const limit = parseLimit(url.searchParams.get('limit'), 20, 100);
  const items = listPaymentHistory({ db, limit });

  logger.info({ msg: 'History requested (Next)', limit });
  return new Response(JSON.stringify({ items }), {
    status: 200,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}

module.exports = {
  runtime: 'nodejs',
  dynamic: 'force-dynamic',
  GET,
};

