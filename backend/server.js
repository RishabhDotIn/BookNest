import app from './app.js';
import { connectDB, sanitizeMongoUri } from './config/db.js';
import { ENV } from './config/env.js';
import { Book } from './models/Book.js';
import { startCronJobs } from './services/cron.service.js';

const startServer = async () => {
  try {
    // 1. Establish database connection before accepting HTTP requests
    const dbConn = await connectDB();

    // 2. Initialize background circulation maintenance cron jobs
    startCronJobs();

    // 2. Safe development seeding: Auto-seed initial demo dataset ONLY in non-production if empty
    if (ENV.NODE_ENV !== 'production') {
      const bookCount = await Book.countDocuments();
      if (bookCount === 0) {
        console.log('[Server] Database is currently empty. Auto-seeding initial development library records...');
        const { seedDatabase } = await import('./scripts/seed.js');
        await seedDatabase();
      }
    } else {
      console.log('[Server] Running in production mode: automatic demo seeding is disabled.');
    }

    // 3. Start HTTP server
    const server = app.listen(ENV.PORT, () => {
      console.log(`[Server] BookNest API Server running in ${ENV.NODE_ENV} mode on port ${ENV.PORT}`);
      console.log(`[Server] Database Connected: host='${dbConn.host}', database='${dbConn.name}'`);
      console.log(`[Server] Health Endpoint: http://localhost:${ENV.PORT}/api/health`);
    });

    const shutdown = async (signal) => {
      console.log(`\n[Server] Received ${signal}. Gracefully closing server...`);
      server.close(async () => {
        const { disconnectDB } = await import('./config/db.js');
        await disconnectDB();
        console.log('[Server] BookNest server and database connections closed cleanly.');
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('[Server] Fatal startup error:', error.message);
    process.exit(1);
  }
};

startServer();
