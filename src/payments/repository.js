function nowIso() {
  return new Date().toISOString();
}

function createPaymentRepo(db) {
  const getIdempotency = db.prepare(
    `SELECT
      id,
      idempotency_key,
      payment_id,
      response_status_code,
      response_body,
      processing_started_at,
      completed_at
    FROM idempotency_requests
    WHERE idempotency_key = ?
  `
  );

  const insertPayment = db.prepare(
    `INSERT INTO payments (id, amount, customer_id, status, processed_at)
     VALUES (?, ?, ?, 'PENDING', NULL)`
  );

  // Resposta inicial persistida: todas as requisições com a mesma chave veem o mesmo corpo
  // enquanto o processamento não termina (cenário 4 / idempotência sob concorrência).
  const insertIdempotency = db.prepare(
    `INSERT INTO idempotency_requests
      (id, idempotency_key, payment_id, response_status_code, response_body, completed_at)
     VALUES (?, ?, ?, 202, ?, NULL)`
  );

  const setPaymentResult = db.prepare(
    `UPDATE payments
     SET status = ?, processed_at = ?
     WHERE id = ?`
  );

  const setIdempotencyResponse = db.prepare(
    `UPDATE idempotency_requests
     SET response_status_code = ?, response_body = ?, completed_at = ?
     WHERE idempotency_key = ?`
  );

  const countPayments = db.prepare(`SELECT COUNT(*) as count FROM payments`);

  const listPayments = db.prepare(
    `
    SELECT
      p.id AS payment_id,
      ir.idempotency_key AS idempotency_key,
      p.amount AS amount,
      p.customer_id AS customer_id,
      p.status AS status,
      p.created_at AS created_at,
      p.processed_at AS processed_at
    FROM payments p
    JOIN idempotency_requests ir ON ir.payment_id = p.id
    ORDER BY COALESCE(p.processed_at, p.created_at) DESC
    LIMIT ?
    `
  );

  const clearAll = () => {
    // Remove primeiro o histórico de idempotência, depois pagamentos.
    // (evita problemas com FK e deixa o estado consistente).
    db.exec('BEGIN IMMEDIATE;');
    try {
      db.exec('DELETE FROM idempotency_requests;');
      db.exec('DELETE FROM payments;');
      db.exec('COMMIT;');
    } catch (err) {
      db.exec('ROLLBACK;');
      throw err;
    }
  };

  return {
    getIdempotency,
    insertPayment,
    insertIdempotency,
    setPaymentResult,
    setIdempotencyResponse,
    countPayments,
    listPayments,
    nowIso,
    clearAll,
  };
}

module.exports = { createPaymentRepo };

