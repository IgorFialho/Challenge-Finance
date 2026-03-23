# Challenge Finance — Payments & Idempotência

Repositório: **[github.com/IgorFialho/Challenge-Finance](https://github.com/IgorFialho/Challenge-Finance)**

```bash
git clone https://github.com/IgorFialho/Challenge-Finance.git
cd Challenge-Finance
npm install
```

Este projeto implementa um serviço de pagamentos com o endpoint:

- `POST /payments`

O endpoint é idempotente via header `Idempotency-Key` e garante consistência mesmo com requisições concorrentes, usando persistência em banco (SQLite) e uma constraint única para impedir duplicidade de processamento.

## Stack

- **Next.js 14** (App Router) — mesma aplicação serve a **API** (Route Handlers) e a **página** em `/`
- **React 18** — UI da home em `app/page.js` (sem JSX no arquivo; usa `React.createElement`)
- **SQLite** via `better-sqlite3`
- **Jest** — testes de idempotência e concorrência

## Estrutura do projeto

```
Challenge-Finance/
├── app/                          # Next.js App Router
│   ├── layout.js                 # Layout raiz (html/body)
│   ├── page.js                   # Página inicial / — formulário + histórico; inclui script /app.js
│   └── payments/
│       ├── route.js              # POST /payments
│       └── history/
│           ├── route.js          # GET /payments/history
│           └── clear/
│               route.js          # POST /payments/history/clear — limpa payments + idempotency_requests
├── public/
│   └── app.js                    # JavaScript no navegador: fetch para API, botões (reenviar, paralelo, histórico)
├── src/
│   ├── db.js                     # Cria/abre SQLite, schema (payments, idempotency_requests)
│   ├── logger.js                 # Logger estruturado (pino)
│   ├── next/
│   │   └── db-singleton.js       # Uma instância de DB por caminho no servidor Next
│   └── payments/
│       ├── process-payment.js    # Regra de idempotência, transações, poll, integração com simulate
│       ├── repository.js         # Statements SQL (get/insert/update/list)
│       ├── simulate.js           # Delay e falha intermitente (env)
│       └── history.js            # Lista e limpeza do histórico para a API
├── tests/
│   └── payments.test.js          # Jest — concorrência, retry SUCCESS/FAILED, timeout PENDING
├── data/                         # diretório do SQLite (payments.sqlite é gerado; não versionado)
├── package.json
└── README.md
```

**Fluxo resumido:** o browser em `/` carrega `public/app.js`, que chama `POST /payments` e `GET /payments/history`. As rotas em `app/payments/` usam `getDb()` e a lógica em `src/payments/`.

## Como rodar o projeto

### Pré-requisitos

- [Node.js](https://nodejs.org/) (versão LTS recomendada, ex.: 18+)
- npm (vem com o Node)

### 1. Instalar dependências

Na raiz do repositório:

```bash
npm install
```

### 2. Subir o servidor de desenvolvimento

```bash
npm start
```

Ou, equivalente (mesmo comando no `package.json`):

```bash
npm run dev
```

Isso executa **`next dev --port 3000`**: servidor de **desenvolvimento** com hot reload.

### 3. Abrir no navegador

- **Interface:** [http://localhost:3000](http://localhost:3000)
- O SQLite padrão fica em **`data/payments.sqlite`** (criado automaticamente), a menos que você defina `DB_PATH`.

### Limpar dados do banco

- Na UI: botão **“Limpar histórico”**, ou  
- Com o servidor rodando: `curl -X POST http://localhost:3000/payments/history/clear`

### Testes

```bash
npm test
```

## Requisitos atendidos

- Idempotência baseada em `Idempotency-Key` (sem cache em memória para a garantia)
- Consistência em concorrência (constraint única + transação)
- Processamento com delay e falha intermitente (configurável por env)
- Persistência do resultado em caso de `SUCCESS` ou `FAILED`
- Logs estruturados (incluindo a identificação da requisição via `Idempotency-Key`)
- Testes automatizados (Jest)
- Frontend simples para criar e reenviar requisições

### Decisões e funcionamento da solução

A idempotência é garantida no backend e persistida em banco (SQLite). Ao receber `POST /payments`, a API lê o header `Idempotency-Key` e trata esse valor como a “chave única” do pedido.

- **Snapshot inicial durante processamento (PENDING)**: a primeira requisição que “ganha” a chave grava no banco um estado inicial com `status HTTP 202` e corpo `{"status":"PENDING"}`. Isso faz com que requisições concorrentes enxerguem um mesmo corpo enquanto o processamento não termina.
- **Concorrência segura (NEW/EXISTING)**: a criação do registro idempotente acontece dentro de uma transação e com uma constraint `UNIQUE` em `idempotency_requests.idempotency_key`. Assim, apenas uma requisição inicia o processamento; as demais entram como `EXISTING`.
- **Retorno consistente para retries**:
  - se o registro já estiver em estado terminal (`SUCCESS`/`FAILED`), a API retorna exatamente a resposta armazenada para aquela chave;
  - se ainda estiver `PENDING`, a API faz polling no banco por um tempo configurável (`IDEMPOTENCY_WAIT_TIMEOUT_MS`) até atingir o estado terminal. Se o timeout ocorrer, retorna o `PENDING` já persistido.
- **Persistência do resultado final**: ao finalizar, o backend atualiza no banco tanto o pagamento (`payments`) quanto a resposta idempotente (`idempotency_requests`) com o `status HTTP` e o JSON final. A partir daí, qualquer retry com a mesma `Idempotency-Key` retorna o mesmo resultado.

### Decisões tomadas

A solução foi desenhada para que a idempotência seja garantida de forma determinística e reutilizável por qualquer tentativa (retry) da mesma requisição, inclusive quando o cliente envia requisições em paralelo.

1. **Escolha do valor da Idempotency-Key**
   - A API lê o header `Idempotency-Key` em `app/payments/route.js`, aceitando tanto `idempotency-key` quanto `Idempotency-Key`. Isso evita divergência de nomenclatura entre clientes.
2. **Modelagem persistente do estado**
   - O banco é a fonte da verdade da idempotência (`src/db.js`).
   - Duas tabelas sustentam o fluxo:
     - `payments`: guarda o status do pagamento (`PENDING`, `SUCCESS`, `FAILED`) e timestamps.
     - `idempotency_requests`: associa uma `idempotency_key` a um `payment_id` e armazena o snapshot de resposta (`response_status_code` e `response_body`).
3. **Snapshot inicial durante processamento (PENDING)**
   - Quando uma chave é criada pela primeira vez, o backend grava imediatamente um snapshot no `idempotency_requests`:
     - HTTP `202`
     - body `{"status":"PENDING"}`
   - Essa decisão garante que tentativas concorrentes com a mesma chave enxerguem o mesmo conteúdo enquanto o processamento ainda está em andamento (`src/payments/process-payment.js`).
4. **Critério NEW/EXISTING e prevenção de duplicidade**
   - O backend toma a decisão dentro de uma transação (`db.transaction()`):
     - `NEW`: quando ainda não existe `idempotency_key` no banco.
     - `EXISTING`: quando já existe.
   - A integridade sob concorrência é reforçada por `UNIQUE` em `idempotency_requests.idempotency_key` (`src/db.js`), garantindo que apenas uma requisição “ganha” a corrida para iniciar o processamento.
5. **Espera por resultado terminal (polling + timeout)**
   - Se o registro estiver `PENDING`, a API faz polling no banco até atingir uma resposta terminal.
   - A “terminalidade” é detectada por `process-payment.js` (quando `response_status_code` e `response_body` estão presentes e o status não é mais `PENDING`).
   - Os parâmetros do polling são configuráveis:
     - `IDEMPOTENCY_WAIT_TIMEOUT_MS`
     - `IDEMPOTENCY_POLL_INTERVAL_MS`
   - Se o timeout ocorrer, a API devolve o snapshot persistido (`202` + `PENDING`) para manter consistência com a regra de idempotência.
6. **Persistência do resultado final**
   - Quem inicia o processamento executa `simulatePayment`.
   - Ao terminar, o backend grava no banco:
     - o status final no `payments`
     - a resposta final em `idempotency_requests` (`response_status_code` + `response_body`)
   - A partir disso, qualquer retry com a mesma `Idempotency-Key` retorna exatamente o mesmo HTTP + body.
7. **Logs para rastreio**
   - O projeto registra eventos de recebimento e conclusão, incluindo `idempotencyKey` e o “resultado” (`NEW/EXISTING` e `paymentStatus`), facilitando depurar cenários de concorrência (`src/payments/process-payment.js`).
8. **Decisões do frontend (tornar o comportamento observável)**
   - O front mostra placeholders quando ainda não há resposta e revela o JSON/HTTP quando existir (em `public/app.js` e `app/page.js`).
   - O botão “Enviar em paralelo (2x)” dispara duas chamadas com a mesma key para demonstrar que ambas recebem o mesmo resultado (ou o mesmo snapshot `PENDING`, dependendo do tempo).
   - O campo `amount` usa uma máscara simples para permitir apenas dígitos antes de enviar ao backend.

## Endpoints

### `POST /payments`

Header:

- `Idempotency-Key` (obrigatório)

Body:

```json
{
  "amount": 100,
  "customerId": "123"
}
```

Retorna sempre o mesmo `status HTTP` e `body` para todas as tentativas com a mesma `Idempotency-Key`.

### `GET /payments/history`

Usado pelo dashboard do frontend para listar as transações mais recentes (últimas `limit`, padrão `20`).

Query:

- `limit` (opcional): quantidade de itens (máximo `100`)

### `POST /payments/history/clear`

Remove todos os registros de `idempotency_requests` e `payments` (reinicia o histórico local).

## Frontend (manual)

Acesse `/`:

- Preencha `amount` e `customerId`
- Envie com `Idempotency-Key` gerada ou definida por você
- Clique em:
  - `Reenviar mesma requisição` (deve retornar exatamente a mesma resposta)
  - `Enviar em paralelo (2x)` (demonstra concorrência com a mesma key)

## Configurações via variáveis de ambiente

Valores padrão:

- `DB_PATH=data/payments.sqlite`
- `PAYMENT_DELAY_MIN_MS=300`
- `PAYMENT_DELAY_MAX_MS=1500`
- `PAYMENT_FAILURE_PROB=0.25`
- `IDEMPOTENCY_WAIT_TIMEOUT_MS=15000`
- `IDEMPOTENCY_POLL_INTERVAL_MS=200`

Exemplos:

```bash
PAYMENT_FAILURE_PROB=1 npm start
```

Força falha sempre (para testar retry após `FAILED`).

## Decisões técnicas (resumo)

- SQLite com tabelas:
  - `payments`: armazena o status do pagamento (`PENDING`, `SUCCESS`, `FAILED`)
  - `idempotency_requests`: armazena a chave; ao criar o registro grava já `202` + `{ "status": "PENDING" }` para que retries vejam o **mesmo** corpo enquanto processa; ao terminar, atualiza para o response final (`SUCCESS`/`FAILED`)
- Garantia de concorrência:
  - `idempotency_requests.idempotency_key` com `UNIQUE`
  - transação para criar registros atômicos
- Para requisições concorrentes:
  - se a key já existe e ainda está em processamento, o handler faz poll até o resultado terminal; se estourar `IDEMPOTENCY_WAIT_TIMEOUT_MS`, devolve o `PENDING` **persistido** (mesmo que um retry imediato receberia)

## Produção (opcional)

Para build e servidor de produção local:

```bash
npm run build
npm run start:prod
```

Em deploy (Vercel, VPS, etc.), configure as mesmas variáveis de ambiente e use o fluxo padrão do Next.js (`next build` / `next start` ou o adaptador do provedor).
