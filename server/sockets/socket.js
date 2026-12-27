import { Server } from 'socket.io';
import { env } from '../config/env.js';

let io = null;

export function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: env.allowedOrigins,
      credentials: true,
      methods: ['GET', 'POST'],
    },
    transports: ['websocket', 'polling'],
  });

  io.on('connection', (socket) => {
    socket.emit('portfolio:connected', { ok: true, ts: Date.now() });

    socket.on('disconnect', () => {
      // handled cleanly by Socket.IO
    });
  });

  return io;
}

export function getIO() {
  return io;
}

/**
 * Broadcasts a public portfolio update event ONLY after MongoDB persistence completes.
 */
export function emitPortfolioUpdate(resource, action = 'updated', payload = {}) {
  if (!io) return;
  io.emit('portfolio:updated', {
    resource,
    action,
    payload,
    timestamp: Date.now(),
  });
}

