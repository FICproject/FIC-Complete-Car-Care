import mongoose from 'mongoose';

mongoose.set('bufferCommands', false);

export async function connectDB() {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
  if (!uri) {
    console.warn('[DB] No MONGO_URI configured — running without MongoDB connection');
    return false;
  }
  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 15000,
      connectTimeoutMS: 15000,
      socketTimeoutMS: 45000,
      maxPoolSize: 20,
      minPoolSize: 2,
      maxIdleTimeMS: 120000,
      retryWrites: true,
      retryReads: true,
      family: 4,
    });
    console.log('[DB] Connected to MongoDB');
    return true;
  } catch (err) {
    console.warn('[DB] MongoDB not connected — some features may not work:', err.message);
    return false;
  }
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
