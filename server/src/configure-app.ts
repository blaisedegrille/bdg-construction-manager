import type { INestApplication } from '@nestjs/common';
import { env } from './env.js';

/** Shared by main.ts and the integration tests, so tests exercise the real setup. */
export function configureApp(app: INestApplication) {
  app.setGlobalPrefix('api');
  app.enableCors({ origin: env.CORS_ORIGINS });
  app.enableShutdownHooks();
}
