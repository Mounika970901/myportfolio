import { io } from 'socket.io-client';

const EXPLICIT_SOCKET_URL = (import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

function shouldEnableSocket() {
  if (typeof window === 'undefined') return false;
  if (EXPLICIT_SOCKET_URL) return true;
  // Vercel serverless does not support persistent Socket.IO WebSocket servers;
  // enable same-origin Socket.IO only in local development.
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1';
}

let socketInstance = null;

export function getSocket() {
  if (!shouldEnableSocket()) return null;
  if (!socketInstance) {
    socketInstance = io(EXPLICIT_SOCKET_URL || undefined, {
      withCredentials: true,
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 12,
      reconnectionDelay: 1500,
    });
  }
  return socketInstance;
}

