const path = require('path');
const { createDb } = require('../db');

const cache = new Map();

function resolveDbPath() {
  if (process.env.DB_PATH) return process.env.DB_PATH;
  return path.join(process.cwd(), 'data', 'payments.sqlite');
}

function getDb() {
  const dbPath = resolveDbPath();
  if (cache.has(dbPath)) return cache.get(dbPath);
  const db = createDb(dbPath);
  cache.set(dbPath, db);
  return db;
}

function closeAllDbs() {
  for (const db of cache.values()) {
    try {
      db.close();
    } catch (_) {
      // ignore
    }
  }
  cache.clear();
}

module.exports = { getDb, closeAllDbs, resolveDbPath };

