import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestApp } from './helpers.js';

let t: Awaited<ReturnType<typeof createTestApp>>;
type Client = Awaited<ReturnType<typeof t.signInAs>>;
let owner: Client;
let stranger: Client;

beforeAll(async () => {
  t = await createTestApp();
});
beforeEach(async () => {
  await t.resetDatabase();
  owner = await t.signInAs('tulaj');
  stranger = await t.signInAs('idegen');
});
afterAll(() => t?.app.close());

const create = async (data: object = {}) =>
  (await owner.post('/projects').send({ name: 'Fürdőszoba', ...data }).expect(201)).body;
const addMember = async (projectId: string, role: 'EDITOR' | 'VIEWER') => {
  const client = await t.signInAs(role.toLowerCase());
  await t.prisma.projectMember.create({ data: { projectId, userId: client.user.id, role } });
  return client;
};

describe('projects', () => {
  it('creates from raw form input and reads back', async () => {
    const project = await create({
      location: ' Pécs ',
      type: '',
      budget: '4 500 000',
      startDate: '2027-01-10',
      endDate: '2027-03-01',
    });
    expect(project).toMatchObject({
      name: 'Fürdőszoba',
      location: 'Pécs',
      type: null,
      budget: 4_500_000,
      currency: 'HUF',
      startDate: '2027-01-10',
      status: 'PLANNING',
      role: 'OWNER',
    });
    expect((await owner.get(`/projects/${project.id}`)).body).toEqual(project);
  });

  it.each([
    [{ name: ' ' }, 'name'],
    [{ budget: 'sok' }, 'budget'],
    [{ budget: 1.5 }, 'budget'],
    [{ budget: 3_000_000_000 }, 'budget'],
    [{ startDate: '2027-02-30' }, 'startDate'],
    [{ startDate: '2027-03-01', endDate: '2027-02-01' }, 'endDate'],
  ])('rejects %j', async (data, path) => {
    const response = await owner.post('/projects').send({ name: 'X', ...data });
    expect(response.status).toBe(400);
    expect(response.body.issues[0].path).toBe(path);
  });

  it('replaces all fields on update', async () => {
    const { id } = await create({ location: 'Pécs', budget: 100 });
    const { body } = await owner.put(`/projects/${id}`).send({ name: 'Új', status: 'ACTIVE' });
    expect(body).toMatchObject({ name: 'Új', status: 'ACTIVE', location: null, budget: null });
  });

  it('searches without case, treating wildcards literally', async () => {
    await create({ name: 'Fürdőszoba', location: 'Pécs' });
    await create({ name: 'Konyha 100%' });
    const names = async (q: string) =>
      (await owner.get(`/projects?q=${encodeURIComponent(q)}`)).body.map((p: { name: string }) => p.name);
    expect(await names('FÜRDŐ')).toEqual(['Fürdőszoba']);
    expect(await names('pécs')).toEqual(['Fürdőszoba']);
    expect(await names('%')).toEqual(['Konyha 100%']);
    expect(await names('')).toHaveLength(2);
  });

  it('archives to a read-only, still searchable project', async () => {
    const { id } = await create();
    await owner.post(`/projects/${id}/archive`).expect(200);
    expect((await owner.get('/projects')).body).toEqual([]);
    expect((await owner.get('/projects?archived=true&q=fürdő')).body).toHaveLength(1);
    const update = await owner.put(`/projects/${id}`).send({ name: 'X' });
    expect([update.status, update.body.code]).toEqual([409, 'PROJECT_ARCHIVED']);
    await owner.post(`/projects/${id}/unarchive`).expect(200);
    await owner.put(`/projects/${id}`).send({ name: 'X' }).expect(200);
  });
});

describe('project isolation and roles', () => {
  it('hides projects from non-members', async () => {
    const { id } = await create();
    expect((await stranger.get('/projects')).body).toEqual([]);
    await stranger.get(`/projects/${id}`).expect(404);
    await stranger.get(`/projects/${id}/members`).expect(404);
    await stranger.put(`/projects/${id}`).send({ name: 'X' }).expect(404);
    await stranger.post(`/projects/${id}/archive`).expect(404);
  });

  it('lets a viewer read only, an editor edit, and only the owner archive', async () => {
    const { id } = await create();
    const viewer = await addMember(id, 'VIEWER');
    const editor = await addMember(id, 'EDITOR');
    expect((await viewer.get(`/projects/${id}`).expect(200)).body.role).toBe('VIEWER');
    await viewer.put(`/projects/${id}`).send({ name: 'X' }).expect(403);
    await editor.put(`/projects/${id}`).send({ name: 'X' }).expect(200);
    await editor.post(`/projects/${id}/archive`).expect(403);
  });

  it('answers malformed ids with 400, not a server error', async () => {
    await owner.get('/projects/nem-uuid').expect(400);
  });
});
