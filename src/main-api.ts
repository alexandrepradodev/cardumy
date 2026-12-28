import { ConfigError, loadConfig } from './infra/config.js';
import { createPostgresContainer } from './infra/container.js';
import { buildApp } from './infra/http/app.js';

let config;
try {
  config = loadConfig(process.env);
} catch (error) {
  // No logger exists yet: config decides the log level.
  if (error instanceof ConfigError) {
    console.error(error.message);
    process.exit(1);
  }
  throw error;
}

// Migrations are not run here: they are a separate step (`pnpm db:migrate`
// locally, `node dist/main-migrate.js` from the image), run once per deploy,
// not by every API process that starts.
const app = buildApp({
  container: createPostgresContainer({
    databaseUrl: config.DATABASE_URL,
    storage: {
      endpoint: config.S3_ENDPOINT,
      publicEndpoint: config.S3_PUBLIC_ENDPOINT,
      region: config.S3_REGION,
      bucket: config.S3_BUCKET,
      accessKeyId: config.S3_ACCESS_KEY_ID,
      secretAccessKey: config.S3_SECRET_ACCESS_KEY,
    },
  }),
  jwtSecret: config.JWT_SECRET,
  logger: { level: config.LOG_LEVEL },
});

// Graceful shutdown: on SIGTERM (sent by Docker, Railway, ECS on deploy)
// stop accepting new requests, finish the in-flight ones, close the
// database pool (onClose hook), then exit.
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    app.log.info({ signal }, 'shutting down');
    app.close().then(
      () => process.exit(0),
      (error: unknown) => {
        app.log.error(error, 'error during shutdown');
        process.exit(1);
      },
    );
  });
}

try {
  // HOST defaults to 0.0.0.0: a container needs to listen on every interface,
  // 127.0.0.1 would only accept connections from inside the container itself.
  await app.listen({ port: config.PORT, host: config.HOST });
} catch (error) {
  app.log.error(error, 'failed to start');
  process.exit(1);
}
