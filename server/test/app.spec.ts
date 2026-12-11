import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Server } from 'node:http';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

let app: INestApplication<Server>;
let prisma: PrismaService;

beforeAll(async () => {
  const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = module.createNestApplication();
  configureApp(app);
  await app.init();
  prisma = app.get(PrismaService);
});

afterAll(() => app?.close());

describe('GET /api/health', () => {
  it('reports ok', async () => {
    await request(app.getHttpServer()).get('/api/health').expect(200, { status: 'ok' });
  });

  it('reports 503 when the database is unavailable', async () => {
    const query = vi.spyOn(prisma, '$queryRaw').mockRejectedValue(new Error('down'));
    await request(app.getHttpServer()).get('/api/health').expect(503);
    query.mockRestore();
  });

  it('allows the client origins through CORS and no others', async () => {
    const allowed = await request(app.getHttpServer()).get('/api/health').set('Origin', 'app://bdg');
    expect(allowed.headers['access-control-allow-origin']).toBe('app://bdg');

    const denied = await request(app.getHttpServer())
      .get('/api/health')
      .set('Origin', 'https://example.com');
    expect(denied.headers['access-control-allow-origin']).toBeUndefined();
  });
});

describe('baseline schema', () => {
  beforeEach(async () => {
    await prisma.project.deleteMany();
    await prisma.user.deleteMany();
  });

  const createUser = () =>
    prisma.user.create({
      data: { email: 'teszt@example.com', displayName: 'Teszt', passwordHash: 'x' },
    });

  it('stores a project with its owner membership', async () => {
    const user = await createUser();
    const project = await prisma.project.create({
      data: {
        name: 'Fürdőszoba felújítás',
        budget: 4_500_000,
        createdById: user.id,
        members: { create: { userId: user.id, role: 'OWNER' } },
      },
      include: { members: true },
    });
    expect(project).toMatchObject({ currency: 'HUF', status: 'PLANNING', archivedAt: null });
    expect(project.members).toHaveLength(1);
  });

  it('rejects a duplicate membership', async () => {
    const user = await createUser();
    const project = await prisma.project.create({ data: { name: 'A', createdById: user.id } });
    const data = { projectId: project.id, userId: user.id, role: 'OWNER' as const };
    await prisma.projectMember.create({ data });
    await expect(prisma.projectMember.create({ data })).rejects.toMatchObject({ code: 'P2002' });
  });
});
