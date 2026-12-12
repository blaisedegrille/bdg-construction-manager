import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTestApp } from './helpers.js';

let t: Awaited<ReturnType<typeof createTestApp>>;
beforeAll(async () => {
  t = await createTestApp();
});
afterAll(() => t?.app.close());

describe('GET /api/health', () => {
  it('reports ok', async () => {
    await t.http().get('/api/health').expect(200, { status: 'ok' });
  });

  it('reports 503 when the database is unavailable', async () => {
    const query = vi.spyOn(t.prisma, '$queryRaw').mockRejectedValue(new Error('down'));
    await t.http().get('/api/health').expect(503);
    query.mockRestore();
  });

  it('allows the client origins through CORS and no others', async () => {
    const allowed = await t.http().get('/api/health').set('Origin', 'app://bdg');
    expect(allowed.headers['access-control-allow-origin']).toBe('app://bdg');

    const denied = await t.http()
      .get('/api/health')
      .set('Origin', 'https://example.com');
    expect(denied.headers['access-control-allow-origin']).toBeUndefined();
  });
});

describe('baseline schema', () => {
  beforeEach(() => t.resetDatabase());

  const createUser = () =>
    t.prisma.user.create({
      data: { email: 'teszt@example.com', displayName: 'Teszt', passwordHash: 'x' },
    });

  it('stores a project with its owner membership', async () => {
    const user = await createUser();
    const project = await t.prisma.project.create({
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
    const project = await t.prisma.project.create({ data: { name: 'A', createdById: user.id } });
    const data = { projectId: project.id, userId: user.id, role: 'OWNER' as const };
    await t.prisma.projectMember.create({ data });
    await expect(t.prisma.projectMember.create({ data })).rejects.toMatchObject({ code: 'P2002' });
  });
});
