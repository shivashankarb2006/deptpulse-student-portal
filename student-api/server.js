const { env, validateEnv } = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const { createApp } = require('./app');

let server;

const startServer = async () => {
  try {
    validateEnv({ requireMongo: true });
    await connectDB(env.mongodbUri || process.env.MONGODB_URI);

    const app = createApp();
    server = app.listen(env.port, () => {
      console.log(`Student API server running on port ${env.port} (${env.nodeEnv})`);
      console.log(`Health endpoint: http://localhost:${env.port}/health`);
      console.log(`Allowed CORS origins: ${env.allowedOrigins.join(', ')}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

const gracefulShutdown = async (signal) => {
  console.log(`\nReceived ${signal}. Shutting down gracefully...`);
  if (server) {
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  } else {
    await disconnectDB();
    process.exit(0);
  }
};

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

startServer();
