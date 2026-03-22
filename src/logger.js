const pino = require('pino');

function createLogger() {
  return pino({
    level: process.env.LOG_LEVEL || 'info',
    redact: ['req.headers.authorization', 'req.headers.cookie'],
    base: undefined,
  });
}

module.exports = { createLogger };

