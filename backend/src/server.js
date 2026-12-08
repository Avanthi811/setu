import http from 'node:http';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';
import { createApp, getAllowedOrigins } from './app.js';
import { attachSocketIO } from './sockets/index.js';

const app = createApp();
const server = http.createServer(app);
const io = attachSocketIO(server, getAllowedOrigins());

async function start() {
  try {
    await connectDB();
  } catch (err) {
    console.error(`MongoDB connection failed: ${err.message}`);
  }

  server.listen(env.PORT, '0.0.0.0', () => {
    console.log(`Setu backend listening on http://0.0.0.0:${env.PORT} (${env.NODE_ENV})`);
  });
}

function shutdown(signal) {
  console.log(`Received ${signal}. Shutting down gracefully...`);
  io.close();
  server.close(async () => {
    await disconnectDB();
    process.exit(0);
  });

  setTimeout(() => {
    console.error('Forced shutdown after timeout.');
    process.exit(1);
  }, 10000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

start();
