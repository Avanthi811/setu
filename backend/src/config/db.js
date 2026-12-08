import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from './logger.js';

/**
 * Connects to MongoDB if a URI is provided.
 * @param {string} [uri]
 */
export async function connectDB(uri = env.MONGO_URI) {
  if (!uri) {
    logger.warn('MONGO_URI is not set; skipping MongoDB connection.');
    return null;
  }

  const conn = await mongoose.connect(uri);
  logger.info('MongoDB connected', { host: conn.connection.host });
  return conn;
}

/**
 * Gracefully closes the active MongoDB connection.
 */
export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    logger.info('MongoDB disconnected');
  }
}
