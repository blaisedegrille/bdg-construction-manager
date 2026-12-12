import { tmpdir } from 'node:os';
import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    env: {
      DATA_DIR: path.join(tmpdir(), 'bdg-server-tests'),
      JWT_SECRET: 'test-secret-test-secret-test-secret',
      DATABASE_URL:
        process.env.TEST_DATABASE_URL ?? 'postgresql://bdg:bdg@localhost:5433/bdg_test',
    },
    globalSetup: './test/global-setup.ts',
    setupFiles: ['reflect-metadata'],
    // All files share one test database.
    fileParallelism: false,
  },
});
