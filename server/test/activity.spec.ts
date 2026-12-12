import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestApp } from './helpers.js';

let t: Awaited<ReturnType<typeof createTestApp>>;
type Client = Awaited<ReturnType<typeof t.signInAs>>;
let owner: Client;
let stranger: Client;
let projectId: string;
let base: string;

beforeAll(async () => {
  t = await createTestApp();
});
beforeEach(async () => {
  await t.resetDatabase();
  owner = await t.signInAs('tulaj');
  stranger = await t.signInAs('idegen');
  projectId = (await owner.post('/projects').send({ name: 'Ház' })).body.id;
  base = `/projects/${projectId}`;
});
afterAll(() => t?.app.close());

const task = async (title: string, data: object = {}) =>
  (await owner.post(`${base}/tasks`).send({ title, ...data }).expect(201)).body;
const activity = async () => (await owner.get(`${base}/activity`).expect(200)).body;

describe('dependencies', () => {
  const depend = (id: string, prerequisiteIds: string[]) =>
    owner.put(`${base}/tasks/${id}/dependencies`).send({ prerequisiteIds });

  it('stores prerequisites and rejects direct and indirect cycles', async () => {
    const [a, b, c] = [await task('a'), await task('b'), await task('c')];
    expect((await depend(b.id, [a.id, a.id]).expect(200)).body.prerequisiteIds).toEqual([a.id]);
    await depend(c.id, [b.id]).expect(200);
    for (const [id, on] of [[a.id, a.id], [a.id, b.id], [a.id, c.id]]) {
      const response = await depend(id, [on]);
      expect([response.status, response.body.code]).toEqual([409, 'DEPENDENCY_CYCLE']);
    }
    await depend(c.id, []).expect(200);
    await depend(a.id, [c.id]).expect(200);
  });

  it('does not let concurrent edits form a cycle', async () => {
    const [a, b] = [await task('a'), await task('b')];
    const statuses = await Promise.all([depend(a.id, [b.id]), depend(b.id, [a.id])]);
    expect(statuses.map((r) => r.status).sort()).toEqual([200, 409]);
  });

  it('rejects tasks of other projects', async () => {
    const other = (await owner.post('/projects').send({ name: 'Más' })).body.id;
    const foreign = (await owner.post(`/projects/${other}/tasks`).send({ title: 'x' })).body;
    await depend((await task('a')).id, [foreign.id]).expect(400);
  });
});

describe('milestones', () => {
  it('can be completed and reopened', async () => {
    const { body } = await owner
      .post(`${base}/milestones`)
      .send({ name: 'Átadás', targetDate: '2027-03-31' })
      .expect(201);
    const url = `${base}/milestones/${body.id}`;
    const done = (await owner.put(url).send({ ...body, completed: true }).expect(200)).body;
    expect(done.completedAt).not.toBeNull();
    expect((await owner.put(url).send({ ...done, completed: false })).body.completedAt).toBeNull();
    await stranger.delete(url).expect(404);
    await owner.delete(url).expect(204);
    await owner.post(`${base}/milestones`).send({ name: 'x', targetDate: '' }).expect(400);
  });
});

describe('comments', () => {
  it('are listed in order and deleted only by their author', async () => {
    const { id } = await task('a');
    const url = `${base}/tasks/${id}/comments`;
    await owner.post(url).send({ body: 'Első' }).expect(204);
    await owner.post(url).send({ body: 'Második' }).expect(204);
    await stranger.get(url).expect(404);
    await t.prisma.projectMember.create({
      data: { projectId, userId: stranger.user.id, role: 'EDITOR' },
    });
    const { body } = await stranger.get(url).expect(200);
    expect(body).toMatchObject([
      { body: 'Első', authorName: 'tulaj', own: false },
      { body: 'Második' },
    ]);
    await stranger.delete(`${url}/${body[0].id}`).expect(404);
    await owner.delete(`${url}/${body[0].id}`).expect(204);
  });
});

describe('activity', () => {
  it('records what changed, by whom, and keeps deleted records readable', async () => {
    const created = await task('Festés', { plannedCost: 100 });
    const url = `${base}/tasks/${created.id}`;
    await owner.put(url).send({ ...created, plannedCost: 200, description: 'Fehér' }).expect(200);
    await owner.put(`${url}/status`).send({ status: 'DONE' }).expect(200);
    await owner.delete(url).expect(204);

    const entries = await activity();
    expect(entries.map((e: { action: string }) => e.action)).toEqual([
      'DELETED',
      'UPDATED',
      'UPDATED',
      'CREATED',
      'CREATED',
    ]);
    expect(entries[0]).toMatchObject({ label: 'Festés', entity: 'TASK', userName: 'tulaj' });
    expect(entries[1].changes).toEqual([{ field: 'status', from: 'TODO', to: 'DONE' }]);
    expect(entries[2].changes).toEqual([
      { field: 'description' },
      { field: 'plannedCost', from: 100, to: 200 },
    ]);
    await stranger.get(`${base}/activity`).expect(404);
  });

  it('ignores saves that change nothing', async () => {
    const created = await task('Festés');
    const before = (await activity()).length;
    await owner.put(`${base}/tasks/${created.id}`).send(created).expect(200);
    expect(await activity()).toHaveLength(before);
  });
});

describe('overview', () => {
  const overview = async (client: Client) =>
    (await client.get('/overview?today=2027-01-10').expect(200)).body;

  it('splits open work into overdue and upcoming', async () => {
    await task('lejárt', { dueDate: '2027-01-09' });
    await task('ma', { dueDate: '2027-01-10' });
    await task('határon', { dueDate: '2027-01-24' });
    await task('túl messze', { dueDate: '2027-01-25' });
    await task('kész', { dueDate: '2027-01-01', status: 'DONE' });
    await owner.post(`${base}/milestones`).send({ name: 'Átadás', targetDate: '2027-01-12' });

    const body = await overview(owner);
    const labels = (items: { label: string }[]) => items.map(({ label }) => label);
    expect(labels(body.overdue)).toEqual(['lejárt']);
    expect(labels(body.upcoming)).toEqual(['ma', 'Átadás', 'határon']);
    expect(body.projects).toMatchObject([
      { name: 'Ház', taskCount: 5, doneCount: 1, overdueCount: 1 },
    ]);
  });

  it('leaves out archived and other people’s projects', async () => {
    await task('lejárt', { dueDate: '2027-01-09' });
    const empty = { projects: [], overdue: [], upcoming: [], activity: [] };
    expect(await overview(stranger)).toEqual(empty);
    await owner.post(`${base}/archive`).expect(200);
    expect(await overview(owner)).toEqual(empty);
  });
});
