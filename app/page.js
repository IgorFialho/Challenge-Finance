const React = require('react');

const styles = `
      :root {
        --bg: #070b14;
        --bg-elevated: #0c1222;
        --surface: rgba(15, 23, 42, 0.75);
        --border: #1e293b;
        --border-strong: #334155;
        --text: #e8eef9;
        --muted: #94a3b8;
        --accent: #3b82f6;
        --accent-soft: rgba(59, 130, 246, 0.15);
        --radius: 10px;
        --radius-lg: 14px;
        --shadow: 0 12px 40px rgba(0, 0, 0, 0.35);
      }
      * { box-sizing: border-box; }
      body {
        font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif;
        margin: 0;
        min-height: 100vh;
        background: var(--bg);
        background-image:
          radial-gradient(ellipse 120% 80% at 50% -30%, rgba(59, 130, 246, 0.12), transparent 55%),
          radial-gradient(ellipse 60% 40% at 100% 50%, rgba(99, 102, 241, 0.06), transparent);
        color: var(--text);
        font-size: 15px;
        line-height: 1.5;
        -webkit-font-smoothing: antialiased;
      }
      main { display: block; }
      .page-shell {
        max-width: 1080px;
        margin: 0 auto;
        padding: 2rem 1.25rem 3rem;
      }
      .page-header {
        margin-bottom: 2rem;
        padding-bottom: 1.25rem;
        border-bottom: 1px solid var(--border);
      }
      h1 {
        margin: 0 0 0.5rem 0;
        font-size: clamp(1.65rem, 4vw, 2.1rem);
        font-weight: 700;
        letter-spacing: -0.02em;
        line-height: 1.2;
        color: var(--text);
      }
      h1::after {
        content: "";
        display: block;
        width: 3rem;
        height: 3px;
        margin-top: 0.75rem;
        border-radius: 2px;
        background: linear-gradient(90deg, var(--accent), #6366f1);
      }
      .lead {
        margin: 0;
        max-width: 52ch;
        color: var(--muted);
        font-size: 0.95rem;
        line-height: 1.55;
      }
      .lead code {
        font-size: 0.88em;
        padding: 0.12em 0.4em;
        border-radius: 6px;
        background: var(--accent-soft);
        color: #93c5fd;
        border: 1px solid rgba(59, 130, 246, 0.25);
      }
      .form-section { margin-bottom: 1.75rem; }
      .form-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 1.25rem 1.5rem;
        align-items: end;
      }
      @media (max-width: 768px) {
        .form-grid { grid-template-columns: 1fr; }
      }
      label {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        font-size: 0.8125rem;
        font-weight: 600;
        color: #cbd5e1;
        letter-spacing: 0.02em;
        text-transform: uppercase;
      }
      input {
        padding: 0.7rem 0.85rem;
        border: 1px solid var(--border-strong);
        border-radius: var(--radius);
        width: 100%;
        min-width: 0;
        background: var(--bg-elevated);
        color: var(--text);
        font-size: 1rem;
        font-weight: 500;
        transition: border-color 0.15s, box-shadow 0.15s;
      }
      input:hover { border-color: #475569; }
      input:focus {
        outline: none;
        border-color: var(--accent);
        box-shadow: 0 0 0 3px var(--accent-soft);
      }
      input::placeholder { color: #64748b; font-weight: 400; }
      .btn-row {
        display: flex;
        flex-wrap: wrap;
        gap: 0.65rem;
        align-items: center;
        margin-bottom: 1.75rem;
      }
      button {
        padding: 0.65rem 1.1rem;
        border-radius: var(--radius);
        border: 1px solid var(--border-strong);
        background: var(--bg-elevated);
        color: var(--text);
        font-size: 0.9375rem;
        font-weight: 600;
        cursor: pointer;
        transition: background 0.15s, border-color 0.15s, transform 0.05s;
      }
      button:active { transform: scale(0.98); }
      button:hover { background: #131b2e; border-color: #475569; }
      button.primary {
        background: var(--text);
        color: var(--bg);
        border-color: var(--text);
      }
      button.primary:hover { background: #fff; border-color: #fff; }
      button.danger-outline {
        border-color: rgba(248, 113, 113, 0.45);
        color: #fca5a5;
        background: transparent;
      }
      button.danger-outline:hover {
        background: rgba(127, 29, 29, 0.25);
        border-color: #f87171;
      }
      :focus-visible {
        outline: 3px solid rgba(59, 130, 246, 0.85);
        outline-offset: 2px;
      }
      .skip-link {
        position: absolute;
        left: -9999px;
        top: 10px;
        background: var(--text);
        color: var(--bg);
        padding: 10px 12px;
        border-radius: var(--radius);
        z-index: 9999;
        font-weight: 600;
      }
      .skip-link:focus-visible { left: 10px; }
      .response-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 1.25rem;
        margin-bottom: 1.75rem;
      }
      @media (max-width: 768px) {
        .response-grid { grid-template-columns: 1fr; }
      }
      .card {
        background: var(--surface);
        border: 1px solid var(--border);
        border-radius: var(--radius-lg);
        padding: 1.15rem 1.25rem;
        box-shadow: var(--shadow);
      }
      .card h3 {
        margin: 0 0 0.85rem 0;
        font-size: 0.9375rem;
        font-weight: 700;
        color: #f1f5f9;
        letter-spacing: -0.01em;
      }
      .response-slot {
        min-height: 140px;
        position: relative;
      }
      .response-empty {
        margin: 0;
        padding: 1.35rem 1.25rem;
        min-height: 140px;
        border-radius: var(--radius);
        border: 1px dashed rgba(148, 163, 184, 0.22);
        background: rgba(5, 8, 20, 0.45);
        color: var(--muted);
        font-size: 0.9rem;
        line-height: 1.5;
        font-weight: 500;
      }
      .response-empty[hidden] { display: none !important; }
      .response-empty strong { color: #cbd5e1; font-weight: 600; }
      pre.response-pre {
        margin: 0;
        min-height: 140px;
        max-height: 320px;
        overflow: auto;
        padding: 1rem 1.1rem;
        background: #050814;
        color: #e2e8f0;
        border-radius: var(--radius);
        border: 1px solid var(--border);
        font-size: 0.8125rem;
        line-height: 1.45;
      }
      pre.response-pre[hidden] { display: none !important; }
      .hint { color: var(--muted); font-size: 0.8125rem; line-height: 1.45; margin: 0.5rem 0 0; }
      .money-input { display: flex; align-items: center; gap: 0.65rem; width: 100%; }
      .money-prefix {
        color: var(--muted);
        font-weight: 700;
        font-size: 0.875rem;
        user-select: none;
        flex-shrink: 0;
      }
      .money-input input { flex: 1 1 auto; min-width: 0; }
      .dashboard-head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
        margin-bottom: 0.75rem;
      }
      .dashboard-head h3 { margin: 0; }
      .dashboard-actions { display: flex; flex-wrap: wrap; gap: 0.5rem; }
      .dashboard-actions button { padding: 0.5rem 0.9rem; font-size: 0.875rem; }
      .table-wrap {
        overflow-x: auto;
        margin: 0 -0.25rem;
        padding: 0 0.25rem;
      }
      .table {
        width: 100%;
        border-collapse: collapse;
        font-variant-numeric: tabular-nums;
      }
      .table th {
        text-align: left;
        font-size: 0.7rem;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: var(--muted);
        font-weight: 700;
        padding: 0.65rem 0.5rem 0.65rem 0;
        border-bottom: 1px solid var(--border);
        white-space: nowrap;
      }
      .table td {
        padding: 0.85rem 0.5rem 0.85rem 0;
        border-bottom: 1px solid rgba(30, 41, 59, 0.8);
        vertical-align: middle;
        font-size: 0.9rem;
      }
      .table tr:last-child td { border-bottom: none; }
      .table td.table-empty {
        text-align: center;
        padding: 2.25rem 1rem;
        color: var(--muted);
        font-size: 0.9rem;
      }
      .mono {
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace;
        font-size: 0.8125rem;
        word-break: break-all;
      }
      .status {
        display: inline-flex;
        align-items: center;
        padding: 0.2rem 0.65rem;
        border-radius: 9999px;
        font-weight: 700;
        font-size: 0.7rem;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        border: 1px solid transparent;
      }
      .status-PENDING {
        background: rgba(234, 179, 8, 0.12);
        color: #facc15;
        border-color: rgba(234, 179, 8, 0.35);
      }
      .status-SUCCESS {
        background: rgba(34, 197, 94, 0.12);
        color: #4ade80;
        border-color: rgba(34, 197, 94, 0.35);
      }
      .status-FAILED {
        background: rgba(248, 113, 113, 0.1);
        color: #f87171;
        border-color: rgba(248, 113, 113, 0.35);
      }
`;

function Page() {
  const emptyLast = React.createElement(
    'p',
    { id: 'resultEmpty', className: 'response-empty' },
    React.createElement('strong', null, 'Nenhuma resposta ainda.'),
    ' Use ',
    React.createElement('strong', null, 'Criar pagamento'),
    ' ou ',
    React.createElement('strong', null, 'Reenviar'),
    ' para ver o JSON e o HTTP status aqui.'
  );
  const preLast = React.createElement('pre', {
    id: 'result',
    className: 'response-pre',
    hidden: true,
    role: 'status',
    'aria-live': 'polite',
    'aria-atomic': 'true',
  });
  const emptyParallel = React.createElement(
    'p',
    { id: 'parallelResultEmpty', className: 'response-empty' },
    React.createElement('strong', null, 'Nenhum envio paralelo ainda.'),
    ' Preencha a ',
    React.createElement('strong', null, 'Idempotency-Key'),
    ' e use ',
    React.createElement('strong', null, 'Enviar em paralelo (2x)'),
    ' para comparar as duas respostas.'
  );
  const preParallel = React.createElement('pre', {
    id: 'parallelResult',
    className: 'response-pre',
    hidden: true,
    role: 'status',
    'aria-live': 'polite',
    'aria-atomic': 'true',
  });

  return React.createElement(
    React.Fragment,
    null,
    React.createElement('style', { dangerouslySetInnerHTML: { __html: styles } }),
    React.createElement('a', { className: 'skip-link', href: '#main' }, 'Pular para o conteúdo'),
    React.createElement(
      'main',
      { id: 'main', className: 'page-shell' },
      React.createElement(
        'header',
        { className: 'page-header' },
        React.createElement('h1', null, 'Payments (Idempotência)'),
        React.createElement(
          'p',
          { className: 'lead' },
          'Use a mesma ',
          React.createElement('code', null, 'Idempotency-Key'),
          ' para reenviar a requisição. O backend deve processar apenas uma vez e retornar sempre a mesma resposta (status HTTP + body).'
        )
      ),
      React.createElement(
        'section',
        { className: 'form-section', 'aria-label': 'Dados do pagamento' },
        React.createElement(
          'div',
          { className: 'form-grid' },
          React.createElement(
            'label',
            null,
            'Quantia (amount)',
            React.createElement(
              'div',
              { className: 'money-input' },
              React.createElement('span', { className: 'money-prefix', 'aria-hidden': 'true' }, 'R$'),
              React.createElement('input', {
                id: 'amount',
                name: 'amount',
                type: 'number',
                inputMode: 'numeric',
                step: '1',
                defaultValue: '100',
                min: '1',
                autoComplete: 'off',
              })
            )
          ),
          React.createElement(
            'label',
            null,
            'Customer ID',
            React.createElement('input', {
              id: 'customerId',
              name: 'customerId',
              type: 'text',
              defaultValue: '123',
              autoComplete: 'off',
            })
          ),
          React.createElement(
            'label',
            null,
            'Idempotency-Key',
            React.createElement('input', {
              id: 'idempotencyKey',
              name: 'idempotencyKey',
              type: 'text',
              autoComplete: 'off',
              placeholder: 'Ex.: abc-123 (ou deixe vazio) …',
            })
          )
        )
      ),
      React.createElement(
        'div',
        { className: 'btn-row' },
        React.createElement(
          'button',
          { type: 'button', className: 'primary', id: 'btnCreate' },
          'Criar pagamento (nova key)'
        ),
        React.createElement('button', { type: 'button', id: 'btnResend' }, 'Reenviar mesma requisição'),
        React.createElement('button', { type: 'button', id: 'btnParallel' }, 'Enviar em paralelo (2x)')
      ),
      React.createElement(
        'div',
        { className: 'response-grid' },
        React.createElement(
          'div',
          { className: 'card' },
          React.createElement('h3', null, 'Resposta (última)'),
          React.createElement('div', { className: 'response-slot' }, emptyLast, preLast)
        ),
        React.createElement(
          'div',
          { className: 'card' },
          React.createElement('h3', null, 'Respostas (paralelo)'),
          React.createElement('div', { className: 'response-slot' }, emptyParallel, preParallel)
        )
      ),
      React.createElement(
        'div',
        { className: 'card', id: 'history-card' },
        React.createElement(
          'div',
          { className: 'dashboard-head' },
          React.createElement('h3', null, 'Dashboard de transações'),
          React.createElement(
            'div',
            { className: 'dashboard-actions' },
            React.createElement('button', { type: 'button', id: 'btnRefreshHistory' }, 'Atualizar'),
            React.createElement(
              'button',
              { type: 'button', className: 'danger-outline', id: 'btnClearHistory' },
              'Limpar histórico'
            )
          )
        ),
        React.createElement('div', {
          id: 'historyStatus',
          className: 'hint',
          role: 'status',
          'aria-live': 'polite',
          'aria-atomic': 'true',
          suppressHydrationWarning: true,
        }),
        React.createElement(
          'div',
          { className: 'table-wrap' },
          React.createElement(
            'table',
            { className: 'table', 'aria-label': 'Lista de transações' },
            React.createElement(
              'thead',
              null,
              React.createElement(
                'tr',
                null,
                React.createElement('th', { scope: 'col' }, 'Idempotency-Key'),
                React.createElement('th', { scope: 'col' }, 'Status'),
                React.createElement('th', { scope: 'col' }, 'Amount'),
                React.createElement('th', { scope: 'col' }, 'Customer'),
                React.createElement('th', { scope: 'col' }, 'Processado')
              )
            ),
            React.createElement('tbody', { id: 'historyBody' })
          )
        )
      )
    ),
    React.createElement('script', { src: '/app.js', defer: true })
  );
}

module.exports = Page;
module.exports.default = Page;
