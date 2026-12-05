import mongoose from 'mongoose';
import { env } from './env.js';

let memoryServerInstance = null;

export async function connectDB(uri = env.mongoUri) {
  mongoose.set('strictQuery', true);

  if (env.useInMemoryDb) {
    if (env.isProduction) {
      throw new Error('In-memory MongoDB mode cannot be activated in production.');
    }
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServerInstance = await MongoMemoryServer.create();
    const memUri = memoryServerInstance.getUri();
    console.warn(
      '⚠️  [DEV ONLY] USE_IN_MEMORY_DB=true is active. All data is temporary and will be lost when the server stops.'
    );
    const conn = await mongoose.connect(memUri);
    return { conn, mode: 'in-memory-dev' };
  }

  if (!uri) {
    throw new Error(
      'MONGO_URI is not configured. Set MONGO_URI to your MongoDB Atlas URI in server/.env, or opt into temporary dev mode with USE_IN_MEMORY_DB=true.'
    );
  }

  const conn = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 8000,
  });
  return { conn, mode: uri.startsWith('mongodb+srv://') ? 'atlas' : 'mongodb' };
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServerInstance) {
    await memoryServerInstance.stop();
    memoryServerInstance = null;
  }
}
