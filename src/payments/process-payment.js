const { v4: uuidv4 } = require('uuid');
const { z } = require('zod');
const { createPaymentRepo } = require('./repository');
const { simulatePayment } = require('./simulate');

const requestSchema = z.object({
  amount: z.number().int().positive(),
  customerId: z.string().min(1),
});

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Resposta final (SUCCESS/FAILED), não o snapshot intermediário 202 PENDING persistido no insert. */
function isTerminalIdempotencyResponse(row) {
  if (!row || row.response_status_code === null || row.response_body === null) return false;
  if (row.response_status_code === 202) {
    try {
      const body = JSON.parse(row.response_body);
      if (body && body.status === 'PENDING') return false;
    } catch {
      /* corpo inválido: tratar como terminal para não travar o cliente */
    }
  }
  return true;
}

function responseFromIdempotencyRow(row) {
  return {
    statusCode: row.response_status_code,
    body: JSON.parse(row.response_body),
  };
}

async function waitForIdempotencyCompletion(repo, idempotencyKey, { timeoutMs, pollIntervalMs }) {
  const start = Date.now();
  // Espera até resposta terminal no banco (PENDING inicial já está persistido para idempotência).
  while (Date.now() - start < timeoutMs) {
    const row = repo.getIdempotency.get(idempotencyKey);
    if (row && isTerminalIdempotencyResponse(row)) {
      return responseFromIdempotencyRow(row);
    }
    await sleep(pollIntervalMs);
  }

  // Devolve o que está gravado (ex.: 202 + PENDING), alinhado a todas as tentativas com a mesma chave.
  const row = repo.getIdempotency.get(idempotencyKey);
  if (row?.response_status_code != null && row?.response_body != null) {
    return responseFromIdempotencyRow(row);
  }
  return { statusCode: 202, body: { status: 'PENDING' } };
}

async function processPayment({
  db,
  logger,
  amount,
  customerId,
  idempotencyKey,
  timeoutMs,
  pollIntervalMs,
}) {
  const repo = createPaymentRepo(db);

  const parsedKey = String(idempotencyKey || '').trim();
  if (!parsedKey) {
    logger?.warn?.({ msg: 'Missing Idempotency-Key header', idempotencyKey });
    return { statusCode: 400, body: { error: 'Missing Idempotency-Key header' } };
  }

  let parsed;
  try {
    parsed = requestSchema.parse({ amount, customerId });
  } catch (err) {
    logger?.warn?.({ msg: 'Invalid request body', err: err?.message, idempotencyKey: parsedKey });
    return { statusCode: 400, body: { error: 'Invalid body. Expected { amount, customerId }' } };
  }

  const { amount: a, customerId: c } = parsed;

  const waitTimeoutMs = timeoutMs ?? Number(process.env.IDEMPOTENCY_WAIT_TIMEOUT_MS ?? '15000');
  const pollInterval = pollIntervalMs ?? Number(process.env.IDEMPOTENCY_POLL_INTERVAL_MS ?? '200');

  // Transação garante consistência e impede "duplo processamento" (unique constraint no idempotency_key).
  const processingDecision = db.transaction(() => {
    const existing = repo.getIdempotency.get(parsedKey);
    if (existing) return { kind: 'EXISTING', existing };

    const paymentId = uuidv4();
    const idempotencyId = uuidv4();
    repo.insertPayment.run(paymentId, a, c);

    try {
      repo.insertIdempotency.run(
        idempotencyId,
        parsedKey,
        paymentId,
        JSON.stringify({ status: 'PENDING' })
      );
      return { kind: 'NEW', paymentId };
    } catch (err) {
      // Concorrência: a outra transação ganhou a race e inseriu a mesma Idempotency-Key.
      const existingNow = repo.getIdempotency.get(parsedKey);
      if (existingNow) return { kind: 'EXISTING', existing: existingNow };
      throw err;
    }
  });

  const decision = processingDecision();

  logger?.info?.({
    msg: 'Idempotency request received',
    idempotencyKey: parsedKey,
    amount: a,
    customerId: c,
    decisionKind: decision.kind,
  });

  if (decision.kind === 'EXISTING') {
    if (isTerminalIdempotencyResponse(decision.existing)) {
      return responseFromIdempotencyRow(decision.existing);
    }

    const awaited = await waitForIdempotencyCompletion(repo, parsedKey, {
      timeoutMs: waitTimeoutMs,
      pollIntervalMs: pollInterval,
    });
    return awaited;
  }

  // NEW: apenas a requisição que criou o registro começa o processamento.
  let result;
  try {
    result = await simulatePayment({ amount: a, customerId: c });
  } catch (err) {
    result = {
      paymentStatus: 'FAILED',
      httpStatusCode: 500,
      responseBody: { status: 'FAILED', customerId: c, amount: a, error: 'Unexpected error' },
    };
    logger?.error?.({ msg: 'Payment processing error', err: err?.message, idempotencyKey: parsedKey });
  }

  db.transaction(() => {
    const processedAt = repo.nowIso();
    repo.setPaymentResult.run(result.paymentStatus, processedAt, decision.paymentId);
    repo.setIdempotencyResponse.run(
      result.httpStatusCode,
      JSON.stringify(result.responseBody),
      processedAt,
      parsedKey
    );
  })();

  logger?.info?.({ msg: 'Idempotency request completed', idempotencyKey: parsedKey, outcome: result.paymentStatus });
  return { statusCode: result.httpStatusCode, body: result.responseBody };
}

module.exports = { processPayment };

