const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

function resolveDbPath(dbPath) {
  if (dbPath) return dbPath;
  if (process.env.DB_PATH) return process.env.DB_PATH;
  return path.join(process.cwd(), 'data', 'payments.sqlite');
}

function ensureParentDir(filePath) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function createDb(dbPath) {
  const resolved = resolveDbPath(dbPath);
  if (resolved !== ':memory:') ensureParentDir(resolved);

  const db = new Database(resolved);
  db.pragma('journal_mode = WAL');
  db.pragma('synchronous = NORMAL');

  db.exec(`
    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      amount INTEGER NOT NULL,
      customer_id TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('PENDING','SUCCESS','FAILED')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      processed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS idempotency_requests (
      id TEXT PRIMARY KEY,
      idempotency_key TEXT NOT NULL UNIQUE,
      payment_id TEXT NOT NULL UNIQUE REFERENCES payments(id) ON DELETE CASCADE,
      response_status_code INTEGER,
      response_body TEXT,
      processing_started_at TEXT NOT NULL DEFAULT (datetime('now')),
      completed_at TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_idempotency_key ON idempotency_requests(idempotency_key);
  `);

  return db;
}

module.exports = { createDb };

