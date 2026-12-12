import type { INestApplication } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { env } from './env.js';

/** Shared by main.ts and the integration tests, so tests exercise the real setup. */
export function configureApp(app: INestApplication) {
  app.setGlobalPrefix('api');
  app.enableCors({ origin: env.CORS_ORIGINS, exposedHeaders: ['Content-Disposition'] });
  app.use((_: Request, response: Response, next: NextFunction) => {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });
  app.enableShutdownHooks();
}
