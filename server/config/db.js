import mongoose from 'mongoose';
import { env } from './env.js';

let isConnected = false;
let connectionPromise = null;
let listenersAttached = false;

export async function connectDB() {
  if (!env.mongodbUri) {
    throw new Error('MONGODB_URI is not configured.');
  }
  if (isConnected && mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }
  if (connectionPromise) {
    return connectionPromise;
  }

  mongoose.set('strictQuery', true);

  if (!listenersAttached) {
    listenersAttached = true;
    mongoose.connection.on('connected', () => {
      isConnected = true;
      console.log('[mongo] Connected to MongoDB');
    });

    mongoose.connection.on('disconnected', () => {
      isConnected = false;
      console.warn('[mongo] Disconnected from MongoDB');
    });

    mongoose.connection.on('error', (err) => {
      console.error('[mongo] Connection error:', err.message);
    });
  }

  connectionPromise = mongoose
    .connect(env.mongodbUri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
    })
    .then((conn) => {
      isConnected = true;
      return conn.connection;
    })
    .finally(() => {
      connectionPromise = null;
    });

  return connectionPromise;
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    isConnected = false;
  }
}

export function getDBStatus() {
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  return states[mongoose.connection.readyState] || 'unknown';
}

