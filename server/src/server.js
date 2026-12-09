import http from 'node:http';
import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import app from './app.js';

let server;

async function startServer() {
  try {
    await connectDB();
  } catch (err) {
    console.warn(`⚠️  Starting server without active MongoDB connection: ${err.message}`);
  }

  server = http.createServer(app);

  server.listen(env.PORT, () => {
    console.log(`🚀 Server running in ${env.NODE_ENV} mode on http://localhost:${env.PORT}`);
  });
}

async function shutdown(signal) {
  console.log(`\n🛑 Received ${signal}. Shutting down gracefully...`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
    console.log('HTTP server closed');
  }
  await disconnectDB();
  console.log('MongoDB connection closed');
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
