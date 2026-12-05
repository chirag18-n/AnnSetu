import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env, validateStartupEnv } from './config/env.js';
import { seedDatabase } from './seeds/seedData.js';

async function startServer() {
  try {
    validateStartupEnv();
    const { mode } = await connectDB(env.mongoUri);
    console.log(`Connected to database (${mode})`);

    if (!env.isProduction && env.seedDemoOnStart) {
      const seeded = await seedDatabase();
      console.log(
        `Seeded Bhopal demo dataset: ${seeded.users.length} users, ${seeded.communityAreas.length} community areas, ${seeded.donations.length} donations`
      );
    }

    const app = createApp();
    const server = app.listen(env.port, '0.0.0.0', () => {
      console.log(`AnnSetu API running on http://localhost:${env.port} (${env.nodeEnv})`);
    });

    const shutdown = async () => {
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

startServer();
