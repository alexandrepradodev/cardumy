import { ConfigError, loadConfig } from './infra/config.js';
import { connectDatabase, runMigrations } from './infra/database.js';

// Applies the pending migrations and exits. Runs once per deploy, before the
// new API starts, from the same image as the API:
//   docker run --rm <image> node dist/main-migrate.js
// It uses drizzle-orm's migrator (a production dependency), not drizzle-kit
// (a dev tool that is not in the image). Already-applied migrations are
// recorded in the database, so running it twice changes nothing.

let config;
try {
  config = loadConfig(process.env);
} catch (error) {
  if (error instanceof ConfigError) {
    console.error(error.message);
    process.exit(1);
  }
  throw error;
}

const connection = connectDatabase(config.DATABASE_URL);
try {
  await runMigrations(connection.db);
  console.log('migrations applied');
} catch (error) {
  console.error('migrations failed', error);
  process.exitCode = 1;
} finally {
  await connection.close();
}
