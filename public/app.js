async function postPayment({ amount, customerId, idempotencyKey }) {
  const res = await fetch('/payments', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify({ amount, customerId }),
  });

  let body = null;
  try {
    body = await res.json();
  } catch (_) {
    body = await res.text();
  }
  return { httpStatusCode: res.status, body };
}

function generateKey() {
  if (globalThis.crypto && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // Fallback simples.
  return `key-${Math.random().toString(16).slice(2)}-${Date.now()}`;
}

function readForm() {
  const amount = Number(document.getElementById('amount').value);
  const customerId = document.getElementById('customerId').value;
  const idempotencyKey = document.getElementById('idempotencyKey').value.trim();
  return { amount, customerId, idempotencyKey };
}

function showResponseOutput(preId, emptyId, text) {
  const pre = document.getElementById(preId);
  const empty = document.getElementById(emptyId);
  if (empty) empty.hidden = true;
  if (pre) {
    pre.hidden = false;
    pre.textContent = text;
  }
}

function writeResult(preId, emptyId, label, result) {
  const body =
    typeof result.body === 'string' ? result.body : JSON.stringify(result.body, null, 2);
  showResponseOutput(preId, emptyId, `${label}\nHTTP ${result.httpStatusCode}\n${body}`);
}

async function fetchHistory({ limit = 20 } = {}) {
  const res = await fetch(`/payments/history?limit=${encodeURIComponent(String(limit))}`);
  if (!res.ok) {
    throw new Error(`Falha ao carregar histórico (HTTP ${res.status})`);
  }
  const data = await res.json();
  return data.items ?? [];
}

function formatMoney(amount) {
  const n = Number(amount);
  if (!Number.isFinite(n)) return String(amount);
  return new Intl.NumberFormat(undefined, { style: 'currency', currency: 'BRL' }).format(n);
}

function formatDateTime(iso) {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'short', timeStyle: 'medium' }).format(d);
}

function setHistoryStatus(text) {
  const el = document.getElementById('historyStatus');
  if (el) el.textContent = text;
}

function renderHistory(items) {
  const tbody = document.getElementById('historyBody');
  if (!tbody) return;

  while (tbody.firstChild) tbody.removeChild(tbody.firstChild);

  if (!items || items.length === 0) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 5;
    td.className = 'table-empty';
    td.textContent = 'Nenhuma transação ainda. Crie um pagamento para ver o histórico aqui.';
    tr.appendChild(td);
    tbody.appendChild(tr);
    return;
  }

  for (const item of items) {
    const tr = document.createElement('tr');

    const tdKey = document.createElement('td');
    const keyEl = document.createElement('span');
    keyEl.className = 'mono';
    keyEl.textContent = item.idempotencyKey;
    tdKey.appendChild(keyEl);

    const tdStatus = document.createElement('td');
    const badge = document.createElement('span');
    badge.className = `status status-${item.status}`;
    badge.textContent = item.status;
    tdStatus.appendChild(badge);

    const tdAmount = document.createElement('td');
    tdAmount.textContent = formatMoney(item.amount);

    const tdCustomer = document.createElement('td');
    tdCustomer.textContent = item.customerId;

    const tdProcessed = document.createElement('td');
    tdProcessed.textContent = formatDateTime(item.processedAt || item.createdAt);

    tr.appendChild(tdKey);
    tr.appendChild(tdStatus);
    tr.appendChild(tdAmount);
    tr.appendChild(tdCustomer);
    tr.appendChild(tdProcessed);

    tbody.appendChild(tr);
  }
}

async function refreshHistory() {
  setHistoryStatus('Carregando histórico…');
  try {
    const items = await fetchHistory({ limit: 20 });
    renderHistory(items);
    setHistoryStatus('Histórico atualizado.');
  } catch (err) {
    setHistoryStatus(String(err?.message ?? err));
  }
}

async function clearHistory() {
  const res = await fetch('/payments/history/clear', { method: 'POST' });
  if (!res.ok) {
    throw new Error(`Falha ao limpar histórico (HTTP ${res.status})`);
  }
}

async function sendOnce({ createNewKey }) {
  const keyEl = document.getElementById('idempotencyKey');
  if (createNewKey || !keyEl.value.trim()) {
    keyEl.value = generateKey();
  }

  const { amount, customerId, idempotencyKey } = readForm();
  const result = await postPayment({ amount, customerId, idempotencyKey });
  writeResult('result', 'resultEmpty', `Idempotency-Key: ${idempotencyKey}`, result);
  return { result, idempotencyKey };
}

async function sendParallel() {
  const { amount, customerId, idempotencyKey } = readForm();
  if (!idempotencyKey) {
    throw new Error('Defina um Idempotency-Key antes de enviar em paralelo.');
  }

  const [r1, r2] = await Promise.all([
    postPayment({ amount, customerId, idempotencyKey }),
    postPayment({ amount, customerId, idempotencyKey }),
  ]);

  const b1 = typeof r1.body === 'string' ? r1.body : JSON.stringify(r1.body, null, 2);
  const b2 = typeof r2.body === 'string' ? r2.body : JSON.stringify(r2.body, null, 2);
  showResponseOutput(
    'parallelResult',
    'parallelResultEmpty',
    `Idempotency-Key: ${idempotencyKey}\n\n#1\nHTTP ${r1.httpStatusCode}\n${b1}\n\n#2\nHTTP ${r2.httpStatusCode}\n${b2}`
  );
  return { idempotencyKey };
}

document.getElementById('btnCreate').addEventListener('click', async () => {
  try {
    await sendOnce({ createNewKey: true });
    await refreshHistory();
  } catch (err) {
    showResponseOutput('result', 'resultEmpty', String(err?.message ?? err));
  }
});

document.getElementById('btnResend').addEventListener('click', async () => {
  try {
    await sendOnce({ createNewKey: false });
    await refreshHistory();
  } catch (err) {
    showResponseOutput('result', 'resultEmpty', String(err?.message ?? err));
  }
});

document.getElementById('btnParallel').addEventListener('click', async () => {
  try {
    await sendParallel();
    await refreshHistory();
  } catch (err) {
    showResponseOutput('parallelResult', 'parallelResultEmpty', String(err?.message ?? err));
  }
});

document.getElementById('btnRefreshHistory').addEventListener('click', async () => {
  await refreshHistory();
});

document.getElementById('btnClearHistory').addEventListener('click', async () => {
  const ok = window.confirm('Tem certeza que deseja limpar o histórico?');
  if (!ok) return;
  setHistoryStatus('Limpando histórico…');
  try {
    await clearHistory();
    await refreshHistory();
  } catch (err) {
    setHistoryStatus(String(err?.message ?? err));
  }
});

// Não executa refresh automático no boot para evitar qualquer diferença
// entre HTML SSR e hidratação do React. O histórico é atualizado por ações
// do usuário (botões/criação/reenvio) já após a hidratação.

// "Máscara" simples: aceita somente dígitos no campo de quantia.
// Mantém o valor como inteiro para o backend.
const amountEl = document.getElementById('amount');
if (amountEl) {
  amountEl.addEventListener('input', () => {
    const digitsOnly = String(amountEl.value).replace(/\D+/g, '');
    // input type="number" aceita string vazia para limpar.
    amountEl.value = digitsOnly;
  });
}

