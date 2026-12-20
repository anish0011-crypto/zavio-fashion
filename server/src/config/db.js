import mongoose from 'mongoose';

let memoryServer = null;

/**
 * Connects to MongoDB using MONGO_URI.
 * If local MongoDB is unavailable and ENABLE_MEMORY_DB_FALLBACK=true in non-production,
 * falls back to an in-memory MongoDB instance so the MERN storefront runs seamlessly.
 */
export const connectDB = async () => {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/zavio_fashion';
  const allowMemoryFallback =
    process.env.ENABLE_MEMORY_DB_FALLBACK === 'true' && process.env.NODE_ENV !== 'production';

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: allowMemoryFallback ? 2500 : 10000,
    });
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    return { mode: 'external', uri };
  } catch (err) {
    if (!allowMemoryFallback) {
      console.error(`MongoDB connection error: ${err.message}`);
      throw err;
    }

    console.warn(`Local/External MongoDB unreachable (${err.message}). Starting in-memory MongoDB fallback...`);
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    const memUri = memoryServer.getUri('zavio_fashion');
    const conn = await mongoose.connect(memUri);
    console.log(`In-Memory MongoDB Connected: ${conn.connection.host}`);
    return { mode: 'memory', uri: memUri };
  }
};

export const disconnectDB = async () => {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
};
