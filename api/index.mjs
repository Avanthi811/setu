import { createApp } from '../backend/src/app.js';
import { connectDB } from '../backend/src/config/db.js';
import { logger } from '../backend/src/config/logger.js';

const app = createApp();
let dbReadyPromise = null;

async function ensureDatabase() {
  if (!dbReadyPromise) {
    dbReadyPromise = connectDB().catch((err) => {
      dbReadyPromise = null;
      logger.error('Vercel DB connection failed', { error: err.message });
      throw err;
    });
  }
  return dbReadyPromise;
}

export default async function handler(req, res) {
  await ensureDatabase();
  return app(req, res);
}
