import mongoose from 'mongoose';

const STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

export async function connectDatabase(uri) {
  if (!uri) {
    console.warn('MONGODB_URI is not set. Starting without a database connection.');
    return false;
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  console.log('MongoDB connected');
  return true;
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export function getDatabaseStatus() {
  const state = mongoose.connection.readyState;
  return {
    state,
    label: STATE_LABELS[state] || 'unknown',
    connected: state === 1,
    name: mongoose.connection.name || null,
  };
}
