import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Server } from 'node:http';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { TokenService } from '../src/auth/token.service.js';
import { configureApp } from '../src/configure-app.js';
import { env } from '../src/env.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { assertTestDatabase } from './test-database.js';

export async function createTestApp() {
  const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app: INestApplication<Server> = module.createNestApplication();
  configureApp(app);
  await app.init();
  const prisma = app.get(PrismaService);

  return {
    app,
    prisma,
    http: () => request(app.getHttpServer()),

    async resetDatabase() {
      assertTestDatabase(env.DATABASE_URL);
      await prisma.$executeRaw`TRUNCATE "User", "Project", "Contractor" CASCADE`;
    },

    /** Creates a user directly and returns request helpers signed in as them. */
    async signInAs(name: string) {
      const user = await prisma.user.create({
        data: { email: `${name}@example.com`, displayName: name, passwordHash: 'unused' },
      });
      const token = await app.get(TokenService).sign(user.id);
      const call = (method: 'get' | 'post' | 'patch' | 'put' | 'delete') => (url: string) =>
        request(app.getHttpServer())[method](`/api${url}`).set('Authorization', `Bearer ${token}`);
      return {
        user,
        token,
        get: call('get'),
        post: call('post'),
        patch: call('patch'),
        put: call('put'),
        delete: call('delete'),
      };
    },
  };
}

