import http from 'node:http';
import { startAgentScheduler, stopAgentScheduler } from './agents/orchestrator.js';
import { createApp, getAllowedOrigins } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { attachSocketIO } from './sockets/index.js';

const app = createApp();
const server = http.createServer(app);
const io = attachSocketIO(server, getAllowedOrigins());

async function start() {
  try {
    await connectDB();
  } catch (err) {
    logger.error('MongoDB connection failed', { error: err.message });
    if (env.NODE_ENV === 'production') {
      process.exit(1);
    }
  }

  if (env.NODE_ENV !== 'test') {
    startAgentScheduler();
  }

  server.listen(env.PORT, '0.0.0.0', () => {
    logger.info('Setu backend listening', { port: env.PORT, env: env.NODE_ENV });
  });
}

function shutdown(signal) {
  logger.info('Graceful shutdown initiated', { signal });
  stopAgentScheduler();
  io.close();
  server.close(async () => {
    await disconnectDB();
    process.exit(0);
  });

  setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

start();
