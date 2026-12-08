import { Server } from 'socket.io';
import { setSocketIO } from '../agents/eventBus.js';

export function attachSocketIO(httpServer, allowedOrigins) {
  const io = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      credentials: true,
    },
  });

  setSocketIO(io);

  io.on('connection', (socket) => {
    socket.on('disconnect', () => {});
  });

  return io;
}
