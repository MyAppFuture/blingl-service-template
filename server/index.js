import Fastify from 'fastify';
import pg from 'pg';
import Redis from 'ioredis';
import { requireAuth } from './middleware/auth.js';

const { Pool } = pg;

// ---------- Database clients ----------
const pgPool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const redis = new Redis(process.env.REDIS_URL);

// ---------- Fastify app ----------
const app = Fastify({
  logger: {
    level: 'info',
    transport: {
      target: 'pino-pretty',
      options: { colorize: true, translateTime: 'HH:MM:ss' },
    },
  },
});

// ---------- Routes ----------
app.get('/', async () => ({
  name: 'blingl-service',
  version: '0.1.0',
  message: 'hello from a Blingl service (replace me)',
}));

app.get('/health', async (request, reply) => {
  const checks = { postgres: 'unknown', redis: 'unknown' };

  try {
    const result = await pgPool.query('SELECT 1 as ok');
    checks.postgres = result.rows[0].ok === 1 ? 'ok' : 'fail';
  } catch (err) {
    checks.postgres = `fail: ${err.message}`;
  }

  try {
    const pong = await redis.ping();
    checks.redis = pong === 'PONG' ? 'ok' : 'fail';
  } catch (err) {
    checks.redis = `fail: ${err.message}`;
  }

  const allOk = Object.values(checks).every((v) => v === 'ok');
  reply.code(allOk ? 200 : 503);
  return { status: allOk ? 'ok' : 'degraded', checks };
});

// Example authenticated endpoint — proves JWT wiring works.
// Delete once you've added your real routes.
app.get('/whoami', { preHandler: requireAuth }, async (request) => ({
  userId: request.userId,
  email: request.userEmail,
  role: request.userRole,
}));

// ---------- Boot ----------
const PORT = Number(process.env.PORT) || 3000;

try {
  await app.listen({ port: PORT, host: '0.0.0.0' });
} catch (err) {
  app.log.error(err);
  process.exit(1);
}

// Graceful shutdown
const shutdown = async (signal) => {
  app.log.info(`${signal} received, shutting down`);
  await app.close();
  await pgPool.end();
  redis.disconnect();
  process.exit(0);
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));