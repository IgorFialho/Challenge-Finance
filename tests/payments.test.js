const fs = require('fs');
const os = require('os');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const { createDb } = require('../src/db');
const { createLogger } = require('../src/logger');
const { processPayment } = require('../src/payments/process-payment');

function makeTempDbPath() {
  const baseDir = fs.mkdtempSync(path.join(os.tmpdir(), 'challenge-payments-'));
  return {
    dbPath: path.join(baseDir, 'payments.sqlite'),
    cleanup: () => fs.rmSync(baseDir, { recursive: true, force: true }),
  };
}

async function buildTestApp({ dbPath }) {
  process.env.LOG_LEVEL = 'silent';
  const logger = createLogger();
  const db = createDb(dbPath);
  return { db, logger };
}

describe('POST /payments (idempotência)', () => {
  beforeEach(() => {
    delete process.env.PAYMENT_FAILURE_PROB;
    delete process.env.PAYMENT_DELAY_MIN_MS;
    delete process.env.PAYMENT_DELAY_MAX_MS;
    delete process.env.IDEMPOTENCY_WAIT_TIMEOUT_MS;
    delete process.env.IDEMPOTENCY_POLL_INTERVAL_MS;
  });

  test('concorrência: duas requisições com a mesma key retornam a mesma resposta', async () => {
    process.env.PAYMENT_FAILURE_PROB = '0';
    process.env.PAYMENT_DELAY_MIN_MS = '30';
    process.env.PAYMENT_DELAY_MAX_MS = '60';
    process.env.IDEMPOTENCY_WAIT_TIMEOUT_MS = '5000';
    process.env.IDEMPOTENCY_POLL_INTERVAL_MS = '50';

    const { dbPath, cleanup } = makeTempDbPath();
    const { db, logger } = await buildTestApp({ dbPath });

    const idempotencyKey = uuidv4();
    const payload = { amount: 100, customerId: '123' };

    const [r1, r2] = await Promise.all([
      processPayment({ db, logger, ...payload, idempotencyKey }),
      processPayment({ db, logger, ...payload, idempotencyKey }),
    ]);

    expect(r1.statusCode).toBe(200);
    expect(r2.statusCode).toBe(200);
    expect(r2.body).toEqual(r1.body);

    const countPayments = db.prepare('SELECT COUNT(*) as count FROM payments').get().count;
    expect(countPayments).toBe(1);

    db.close();
    cleanup();
  });

  test('retry após FAILED: não processa novamente e retorna o mesmo resultado', async () => {
    process.env.PAYMENT_FAILURE_PROB = '1';
    process.env.PAYMENT_DELAY_MIN_MS = '30';
    process.env.PAYMENT_DELAY_MAX_MS = '60';
    process.env.IDEMPOTENCY_WAIT_TIMEOUT_MS = '5000';
    process.env.IDEMPOTENCY_POLL_INTERVAL_MS = '50';

    const { dbPath, cleanup } = makeTempDbPath();
    const { db, logger } = await buildTestApp({ dbPath });

    const idempotencyKey = uuidv4();
    const payload = { amount: 50, customerId: 'C-1' };

    const first = await processPayment({ db, logger, ...payload, idempotencyKey });

    expect(first.statusCode).toBe(500);
    expect(first.body.status).toBe('FAILED');

    const second = await processPayment({ db, logger, ...payload, idempotencyKey });
    expect(second.statusCode).toBe(500);
    expect(second.body).toEqual(first.body);

    const payments = db.prepare('SELECT status FROM payments').all();
    expect(payments).toHaveLength(1);
    expect(payments[0].status).toBe('FAILED');

    db.close();
    cleanup();
  });

  test('retry após SUCCESS: retorna exatamente a mesma resposta', async () => {
    process.env.PAYMENT_FAILURE_PROB = '0';
    process.env.PAYMENT_DELAY_MIN_MS = '10';
    process.env.PAYMENT_DELAY_MAX_MS = '20';
    process.env.IDEMPOTENCY_WAIT_TIMEOUT_MS = '5000';
    process.env.IDEMPOTENCY_POLL_INTERVAL_MS = '50';

    const { dbPath, cleanup } = makeTempDbPath();
    const { db, logger } = await buildTestApp({ dbPath });

    const idempotencyKey = uuidv4();
    const payload = { amount: 10, customerId: 'X' };

    const first = await processPayment({ db, logger, ...payload, idempotencyKey });
    expect(first.statusCode).toBe(200);
    expect(first.body.status).toBe('SUCCESS');

    const second = await processPayment({ db, logger, ...payload, idempotencyKey });
    expect(second.statusCode).toBe(200);
    expect(second.body).toEqual(first.body);

    const countPayments = db.prepare('SELECT COUNT(*) as count FROM payments').get().count;
    expect(countPayments).toBe(1);

    db.close();
    cleanup();
  });

  test('timeout na espera: PENDING idêntico no banco; após conclusão retorna SUCCESS', async () => {
    process.env.PAYMENT_FAILURE_PROB = '0';
    process.env.PAYMENT_DELAY_MIN_MS = '400';
    process.env.PAYMENT_DELAY_MAX_MS = '500';
    process.env.IDEMPOTENCY_POLL_INTERVAL_MS = '25';

    const { dbPath, cleanup } = makeTempDbPath();
    const { db, logger } = await buildTestApp({ dbPath });

    const idempotencyKey = uuidv4();
    const payload = { amount: 1, customerId: 'slow-client' };

    const owner = processPayment({ db, logger, ...payload, idempotencyKey });
    await new Promise((r) => setTimeout(r, 40));

    const [waitA, waitB] = await Promise.all([
      processPayment({ db, logger, ...payload, idempotencyKey, timeoutMs: 90 }),
      processPayment({ db, logger, ...payload, idempotencyKey, timeoutMs: 90 }),
    ]);

    expect(waitA.statusCode).toBe(202);
    expect(waitB.statusCode).toBe(202);
    expect(waitA.body).toEqual(waitB.body);
    expect(waitA.body.status).toBe('PENDING');

    await owner;

    const after = await processPayment({ db, logger, ...payload, idempotencyKey });
    expect(after.statusCode).toBe(200);
    expect(after.body.status).toBe('SUCCESS');

    db.close();
    cleanup();
  });
});

