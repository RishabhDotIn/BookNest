import mongoose from 'mongoose';
import dns from 'dns';
import { ENV } from './env.js';

// Ensure reliable DNS resolution for MongoDB Atlas SRV records on Windows
try {
  if (dns && typeof dns.setServers === 'function') {
    dns.setDefaultResultOrder?.('ipv4first');
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  }
} catch (e) {
  // Graceful fallback if environment restricts custom DNS servers
}

let memMongo = null;

// Helper to mask credentials in MongoDB URI for safe logging
export const sanitizeMongoUri = (uri) => {
  if (!uri) return 'embedded in-memory instance';
  return uri.replace(/\/\/([^:]+):([^@]+)@/, '//$1:***@');
};

export const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  let uri = ENV.MONGODB_URI;

  // Check if a placeholder was left or if URI is empty
  if (!uri || uri.includes('<paste') || uri.includes('<username>') || uri.includes('<password>')) {
    console.log('[DB] No external MONGODB_URI configured in .env (or placeholder present).');
    console.log("[DB] Initializing embedded in-memory MongoDB replica set for 'booknest' database...");
    try {
      const { MongoMemoryServer } = await import('mongodb-memory-server');
      memMongo = await MongoMemoryServer.create({
        instance: {
          dbName: 'booknest',
        },
      });
      uri = memMongo.getUri();
      console.log(`[DB] Embedded in-memory MongoDB running successfully for database: 'booknest'`);
    } catch (err) {
      console.error('[DB] Failed to launch in-memory MongoDB:', err.message);
      throw err;
    }
  }

  try {
    const maskedUri = sanitizeMongoUri(uri);
    console.log(`[DB] Connecting to MongoDB at: ${maskedUri}...`);

    const dbName = process.env.NODE_ENV === 'test' ? 'booknest_test' : 'booknest';
    const conn = await mongoose.connect(uri, {
      dbName,
      serverSelectionTimeoutMS: 5000,
      maxPoolSize: 10, // Optimized connection pool limit for MongoDB Atlas free tier (M0)
    });

    console.log(`[DB] Successfully connected to MongoDB host: ${conn.connection.host}, database: '${conn.connection.name}'`);
    return conn.connection;
  } catch (error) {
    // Categorize connection failure modes without exposing credentials
    const maskedUri = sanitizeMongoUri(uri);
    if (error.message.includes('bad auth') || error.message.includes('Authentication failed')) {
      console.error(`[DB Configuration Issue] Authentication failed for MongoDB Atlas at ${maskedUri}. Please verify database user credentials in .env.`);
    } else if (error.message.includes('ETIMEDOUT') || error.message.includes('ENOTFOUND') || error.message.includes('serverSelectionTimeoutMS')) {
      console.error(`[DB Configuration Issue] Connection timed out for ${maskedUri}. This typically indicates an IP Access List restriction on MongoDB Atlas (Network Access -> allow current IP / 0.0.0.0/0).`);
    } else {
      console.error(`[DB Connection Error] Failed to connect to MongoDB at ${maskedUri}:`, error.message);
    }
    throw error;
  }
};

export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memMongo) {
    await memMongo.stop();
    memMongo = null;
  }
};
