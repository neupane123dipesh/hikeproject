import { createApp } from './src/app.js';
import { env } from './src/config/env.js';
import { connectDatabase, disconnectDatabase } from './src/config/database.js';

async function startServer() {
  try {
    await connectDatabase(env.mongoUri);
    const app = createApp();

    const server = app.listen(env.port, () => {
      console.log(`TrailAtlas API listening on http://localhost:${env.port} (${env.nodeEnv})`);
    });

    async function shutdown(signal) {
      console.log(`\n${signal} received. Shutting down gracefully...`);
      server.close(async () => {
        await disconnectDatabase();
        process.exit(0);
      });
    }

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('Failed to start TrailAtlas API:', error.message);
    process.exit(1);
  }
}

startServer();
