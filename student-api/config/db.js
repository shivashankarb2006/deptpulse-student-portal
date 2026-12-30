const mongoose = require('mongoose');

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting'
};

// Cache the Mongoose connection across serverless invocations on Fluid Compute.
const globalCacheKey = '__deptpulseMongoose';
if (!globalThis[globalCacheKey]) {
  globalThis[globalCacheKey] = { conn: null, promise: null, uri: null };
}
const cached = globalThis[globalCacheKey];

const getDbState = () => {
  const state = mongoose.connection.readyState;
  return READY_STATE_LABELS[state] || 'unknown';
};

const isDbConnected = () => mongoose.connection.readyState === 1;

const connectDB = async (uri = process.env.MONGODB_URI) => {
  if (!uri || typeof uri !== 'string' || !uri.trim()) {
    throw new Error('MONGODB_URI is not configured. Provide a valid MongoDB connection string.');
  }

  const trimmedUri = uri.trim();

  // Reuse an active connection to the same URI.
  if (isDbConnected() && cached.conn && cached.uri === trimmedUri) {
    return cached.conn;
  }

  // If switching URIs (e.g., tests), close the previous connection cleanly first.
  if (cached.uri && cached.uri !== trimmedUri && mongoose.connection.readyState !== 0) {
    await disconnectDB();
  }

  if (!cached.promise) {
    mongoose.set('strictQuery', true);
    cached.uri = trimmedUri;
    cached.promise = mongoose
      .connect(trimmedUri, {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 10000,
        socketTimeoutMS: 45000,
        bufferCommands: false
      })
      .then((mongooseInstance) => {
        if (mongoose.connection.readyState !== 1) {
          throw new Error('MongoDB connection did not reach connected state.');
        }
        console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
        return mongooseInstance.connection;
      })
      .catch((error) => {
        // Clear failed promise so subsequent requests can retry cleanly.
        cached.promise = null;
        cached.conn = null;
        cached.uri = null;
        throw error;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
};

const disconnectDB = async () => {
  cached.promise = null;
  cached.conn = null;
  cached.uri = null;
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};

module.exports = {
  connectDB,
  disconnectDB,
  getDbState,
  isDbConnected
};
