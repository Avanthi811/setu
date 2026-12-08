import mongoose from 'mongoose';

export function getHealth(_req, res) {
  const dbReady = mongoose.connection.readyState === 1;
  res.status(200).json({
    status: 'OK',
    service: 'setu-backend',
    db: dbReady ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  });
}
