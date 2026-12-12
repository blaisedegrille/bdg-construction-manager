import 'dotenv/config';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const schema = z.object({
  HOST: z.string().default('127.0.0.1'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_URL: z.url().default('postgresql://bdg:bdg@localhost:5433/bdg'),
  /** Secrets and other files the API owns; defaults to server/data. */
  DATA_DIR: z.string().default(fileURLToPath(new URL('../data', import.meta.url))),
  JWT_SECRET: z.string().min(32).optional(),
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:5173,app://bdg')
    .transform((value) => value.split(',').map((origin) => origin.trim())),
});

export const env = schema.parse(process.env);
