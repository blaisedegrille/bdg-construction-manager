import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestApp } from './helpers.js';

let t: Awaited<ReturnType<typeof createTestApp>>;
type Client = Awaited<ReturnType<typeof t.signInAs>>;
let owner: Client;
let base: string;
let otherBase: string;
let projectId: string;

beforeAll(async () => {
  t = await createTestApp();
});
beforeEach(async () => {
  await t.resetDatabase();
  owner = await t.signInAs('tulaj');
  projectId = (await owner.post('/projects').send({ name: 'A' })).body.id;
  base = `/projects/${projectId}`;
  otherBase = `/projects/${(await owner.post('/projects').send({ name: 'B' })).body.id}`;
});
afterAll(() => t?.app.close());

const stage = async (name: string, at = base) =>
  (await owner.post(`${at}/stages`).send({ name }).expect(201)).body;
const task = async (data: object = {}) =>
  (await owner.post(`${base}/tasks`).send({ title: 'Csempézés', ...data }).expect(201)).body;
const contractor = async () =>
  (await owner.post('/contractors').send({ name: 'Burkoló Béla', email: '' }).expect(201)).body;

describe('stages', () => {
  it('keeps the order in which stages were added, and reorders', async () => {
    const [a, b, c] = [await stage('Bontás'), await stage('Gépészet'), await stage('Burkolás')];
    const names = async () =>
      (await owner.get(`${base}/stages`)).body.map((s: { name: string }) => s.name);
    expect(await names()).toEqual(['Bontás', 'Gépészet', 'Burkolás']);
    await owner.put(`${base}/stages/order`).send({ ids: [c.id, a.id, b.id] }).expect(200);
    expect(await names()).toEqual(['Burkolás', 'Bontás', 'Gépészet']);
  });

  it('rejects an incomplete, duplicated or foreign order', async () => {
    const [a, b] = [await stage('1'), await stage('2')];
    const foreign = await stage('3', otherBase);
    for (const ids of [[a.id], [a.id, a.id], [a.id, foreign.id], [a.id, b.id, foreign.id]]) {
      await owner.put(`${base}/stages/order`).send({ ids }).expect(400);
    }
  });

  it('keeps the tasks of a deleted stage', async () => {
    const { id } = await stage('Bontás');
    await task({ stageId: id });
    await owner.delete(`${base}/stages/${id}`).expect(204);
    expect((await owner.get(`${base}/tasks`)).body).toMatchObject([{ stageId: null }]);
  });
});

describe('tasks', () => {
  it('stores raw form input', async () => {
    const created = await task({
      estimatedHours: '12,5',
      plannedCost: '250 000',
      dueDate: '2027-02-01',
      stageId: '',
      assignee: '',
      checklist: [{ text: 'Fuga', done: false }],
    });
    expect(created).toMatchObject({
      estimatedHours: 12.5,
      plannedCost: 250_000,
      dueDate: '2027-02-01',
      stageId: null,
      assignee: null,
      status: 'TODO',
      priority: 'NORMAL',
      checklist: [{ text: 'Fuga', done: false }],
    });
    expect((await owner.get(`${base}/tasks`)).body).toEqual([created]);
  });

  it('is assigned to a member or a contractor, never both', async () => {
    const { id } = await contractor();
    const [member] = (await owner.get(`${base}/members`)).body;
    const created = await task({ assignee: `contractor:${id}` });
    expect(created.assigneeName).toBe('Burkoló Béla');
    const { body } = await owner
      .put(`${base}/tasks/${created.id}`)
      .send({ ...created, assignee: `member:${member.id}` });
    expect(body).toMatchObject({ assignee: `member:${member.id}`, assigneeName: 'tulaj' });
    await expect(
      t.prisma.task.update({ where: { id: created.id }, data: { contractorId: id } }),
    ).rejects.toThrow(/Task_single_assignee/);
  });

  it('rejects references into other projects', async () => {
    const foreignStage = await stage('X', otherBase);
    const [foreignMember] = (await owner.get(`${otherBase}/members`)).body;
    for (const data of [
      { stageId: foreignStage.id },
      { assignee: `member:${foreignMember.id}` },
      { assignee: `contractor:${crypto.randomUUID()}` },
    ]) {
      const response = await owner.post(`${base}/tasks`).send({ title: 'X', ...data });
      expect([response.status, response.body.code]).toEqual([400, 'INVALID_REFERENCE']);
    }
  });

  it('records completion once and clears it on reopening', async () => {
    const created = await task();
    const set = async (status: string) =>
      (await owner.put(`${base}/tasks/${created.id}/status`).send({ status }).expect(200)).body;
    const done = await set('DONE');
    expect(done.completedAt).not.toBeNull();
    const edited = await owner.put(`${base}/tasks/${created.id}`).send({ ...done, title: 'Új' });
    expect(edited.body.completedAt).toBe(done.completedAt);
    expect((await set('BLOCKED')).completedAt).toBeNull();
  });

  it('cannot be reached through another project', async () => {
    const { id } = await task();
    await owner.put(`${otherBase}/tasks/${id}`).send({ title: 'X' }).expect(404);
    await owner.put(`${otherBase}/tasks/${id}/status`).send({ status: 'DONE' }).expect(404);
    await owner.delete(`${otherBase}/tasks/${id}`).expect(404);
    await owner.delete(`${base}/tasks/${id}`).expect(204);
  });
});

it('denies planning to strangers, viewers and on archived projects', async () => {
  const stranger = await t.signInAs('idegen');
  await stranger.get(`${base}/tasks`).expect(404);
  await stranger.get(`${base}/stages`).expect(404);
  await t.prisma.projectMember.create({
    data: { projectId, userId: stranger.user.id, role: 'VIEWER' },
  });
  await stranger.get(`${base}/tasks`).expect(200);
  await stranger.post(`${base}/tasks`).send({ title: 'X' }).expect(403);
  await stranger.post(`${base}/stages`).send({ name: 'X' }).expect(403);
  await owner.post(`${base}/archive`).expect(200);
  await owner.post(`${base}/tasks`).send({ title: 'X' }).expect(409);
});

it('updates and deactivates contractors', async () => {
  const created = await contractor();
  expect(created.email).toBeNull();
  const { body } = await owner.put(`/contractors/${created.id}`).send({ ...created, active: false });
  expect(body).toEqual({ ...created, active: false });
  await owner.post('/contractors').send({ name: 'X', email: 'nem-email' }).expect(400);
  await owner.put(`/contractors/${crypto.randomUUID()}`).send({ name: 'X' }).expect(404);
});
