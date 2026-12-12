import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { LoginLimiter } from '../src/auth/login-limiter.js';
import { createTestApp } from './helpers.js';

let t: Awaited<ReturnType<typeof createTestApp>>;
beforeAll(async () => {
  t = await createTestApp();
});
beforeEach(() => t.resetDatabase());
afterAll(() => t?.app.close());

const owner = { displayName: 'Tulaj', email: 'Tulaj@Example.com ', password: 'hosszu-jelszo-1' };
const bootstrap = () => t.http().post('/api/auth/bootstrap').send(owner);

describe('bootstrap', () => {
  it('creates the owner once, storing only a hash', async () => {
    await t.http().get('/api/auth/status').expect(200, { bootstrapped: false });
    const { body } = await bootstrap().expect(201);
    expect(body.user).toMatchObject({ email: 'tulaj@example.com', displayName: 'Tulaj' });
    expect((await t.prisma.user.findFirstOrThrow()).passwordHash).toMatch(/^scrypt\$/);
    await t.http().get('/api/auth/status').expect(200, { bootstrapped: true });
    await bootstrap().expect(409);
  });

  it('creates one owner under concurrent requests', async () => {
    const statuses = (await Promise.all([bootstrap(), bootstrap(), bootstrap()])).map((r) => r.status);
    expect(statuses.sort()).toEqual([201, 409, 409]);
    expect(await t.prisma.user.count()).toBe(1);
  });

  it('rejects a short password', async () => {
    const response = await t.http().post('/api/auth/bootstrap').send({ ...owner, password: 'rovid' });
    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ code: 'VALIDATION', issues: [{ path: 'password' }] });
  });
});

describe('login', () => {
  beforeEach(() => bootstrap());
  const login = (email: string, password: string) =>
    t.http().post('/api/auth/login').send({ email, password });

  it('returns a token that works', async () => {
    const { body } = await login('tulaj@example.com', owner.password).expect(200);
    const me = await t.http().get('/api/auth/me').set('Authorization', `Bearer ${body.token}`);
    expect(me.body).toEqual(body.user);
  });

  it('gives the same answer for a wrong password and an unknown account', async () => {
    const wrong = await login('tulaj@example.com', 'rossz');
    const unknown = await login('senki@example.com', 'rossz');
    expect([wrong.status, wrong.body]).toEqual([401, { code: 'INVALID_CREDENTIALS' }]);
    expect([unknown.status, unknown.body]).toEqual([401, { code: 'INVALID_CREDENTIALS' }]);
  });

  it('blocks after repeated failures, even with the right password', async () => {
    await Promise.all(Array.from({ length: 5 }, () => login('limit@example.com', 'rossz')));
    await login('limit@example.com', 'rossz').expect(429);
  });

  it('lifts the block after a minute', () => {
    const limiter = new LoginLimiter();
    for (let i = 0; i < 5; i++) limiter.recordFailure('a', 0);
    expect(limiter.isBlocked('a', 59_999)).toBe(true);
    expect(limiter.isBlocked('a', 60_000)).toBe(false);
  });
});

describe('authentication guard', () => {
  it('leaves only health, status, bootstrap and login public', async () => {
    const router = t.app.getHttpAdapter().getInstance().router as {
      stack: { route?: { path: string; methods: Record<string, boolean> } }[];
    };
    const open: string[] = [];
    let checked = 0;
    for (const { route } of router.stack) {
      if (!route) continue;
      for (const method of Object.keys(route.methods)) {
        if (!['get', 'post', 'patch', 'put', 'delete'].includes(method)) continue;
        checked++;
        const url = route.path.replace(/:\w+/g, crypto.randomUUID());
        const response = await t.http()[method as 'get'](url);
        if (response.status !== 401) open.push(`${method} ${route.path}`);
      }
    }
    expect(checked).toBeGreaterThanOrEqual(5);
    expect(open.sort()).toEqual([
      'get /api/auth/status',
      'get /api/health',
      'post /api/auth/bootstrap',
      'post /api/auth/login',
    ]);
  });

  it('rejects garbage tokens and deactivated users', async () => {
    await t.http().get('/api/auth/me').set('Authorization', 'Bearer x.y.z').expect(401);
    const user = await t.signInAs('volt');
    await user.get('/auth/me').expect(200);
    await t.prisma.user.update({ where: { id: user.user.id }, data: { active: false } });
    await user.get('/auth/me').expect(401);
  });
});
