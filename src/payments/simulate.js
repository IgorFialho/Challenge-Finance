function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getEnvInt(name, fallback) {
  const v = process.env[name];
  if (v === undefined) return fallback;
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) ? n : fallback;
}

function pickDelayMs() {
  const min = getEnvInt('PAYMENT_DELAY_MIN_MS', 300);
  const max = getEnvInt('PAYMENT_DELAY_MAX_MS', 1500);
  if (max <= min) return min;
  return min + Math.floor(Math.random() * (max - min + 1));
}

function pickFailure() {
  const prob = Number(process.env.PAYMENT_FAILURE_PROB ?? '0.25');
  if (!Number.isFinite(prob)) return 0.25;
  if (prob <= 0) return false;
  if (prob >= 1) return true;
  return Math.random() < prob;
}

async function simulatePayment({ amount, customerId }) {
  // Simula processamento demorado e falhas intermitentes.
  // O desafio pede persistir o resultado e retornar o mesmo response
  // para tentativas com a mesma Idempotency-Key.
  const delayMs = pickDelayMs();
  await sleep(delayMs);

  if (pickFailure()) {
    return {
      paymentStatus: 'FAILED',
      httpStatusCode: 500,
      responseBody: {
        status: 'FAILED',
        customerId,
        amount,
      },
    };
  }

  return {
    paymentStatus: 'SUCCESS',
    httpStatusCode: 200,
    responseBody: {
      status: 'SUCCESS',
      customerId,
      amount,
    },
  };
}

module.exports = { simulatePayment };

