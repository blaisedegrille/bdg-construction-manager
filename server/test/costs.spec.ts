import type { CostType } from '@bdg/contracts';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { summarize, type SummaryEntry, type SummaryTask } from '../src/costs/summary.js';
import { createTestApp } from './helpers.js';

describe('summarize', () => {
  const task = (id: string, data: Partial<SummaryTask> = {}): SummaryTask => ({
    id,
    title: id,
    stageId: null,
    plannedCost: null,
    ...data,
  });
  const entry = (type: CostType, amount: number, data: Partial<SummaryEntry> = {}): SummaryEntry => ({
    id: crypto.randomUUID(),
    type,
    category: 'OTHER',
    amount,
    taskId: null,
    commitmentId: null,
    ...data,
  });
  const total = (entries: SummaryEntry[], tasks: SummaryTask[] = []) =>
    summarize(tasks, entries, []).total;

  it('is zero for an empty project', () => {
    expect(total([])).toEqual({ planned: 0, committed: 0, paid: 0, expected: 0 });
  });

  it('keeps the three kinds of amounts apart', () => {
    expect(total([entry('ESTIMATE', 100), entry('COMMITMENT', 90), entry('PAYMENT', 20)])).toEqual({
      planned: 100,
      committed: 90,
      paid: 20,
      expected: 110,
    });
  });

  it('does not count a commitment and its payments twice', () => {
    const c = { id: 'c' };
    const pay = (amount: number) => entry('PAYMENT', amount, { commitmentId: 'c' });
    expect(total([entry('COMMITMENT', 100, c), pay(30), pay(20)]).expected).toBe(100);
    expect(total([entry('COMMITMENT', 100, c), pay(100)]).expected).toBe(100);
    expect(total([entry('COMMITMENT', 100, c), pay(130)]).expected).toBe(130);
  });

  it('lets estimates replace a task’s planned cost', () => {
    const tasks = [task('a', { plannedCost: 50 }), task('b', { plannedCost: 70 })];
    expect(total([entry('ESTIMATE', 60, { taskId: 'a' })], tasks).planned).toBe(130);
    expect(total([entry('ESTIMATE', 5)], tasks).planned).toBe(125);
  });

  it('breaks down by category, stage and task, each adding up to the total', () => {
    const tasks = [task('a', { stageId: 's', plannedCost: 50 }), task('b')];
    const entries = [
      entry('COMMITMENT', 100, { id: 'c', category: 'LABOR', taskId: 'a' }),
      entry('PAYMENT', 40, { commitmentId: 'c', category: 'LABOR', taskId: 'b' }),
      entry('PAYMENT', 10, { category: 'MATERIAL' }),
    ];
    const summary = summarize(tasks, entries, [{ id: 's', name: 'Bontás' }]);
    expect(summary.byStage).toEqual([
      { key: 's', label: 'Bontás', planned: 50, committed: 100, paid: 0, expected: 60 },
      { key: null, label: null, planned: 0, committed: 0, paid: 50, expected: 50 },
    ]);
    for (const rows of [summary.byCategory, summary.byStage, summary.byTask]) {
      for (const key of ['planned', 'committed', 'paid', 'expected'] as const) {
        expect(rows.reduce((sum, row) => sum + row[key], 0)).toBe(summary.total[key]);
      }
    }
  });
});

describe('cost API', () => {
  let t: Awaited<ReturnType<typeof createTestApp>>;
  let owner: Awaited<ReturnType<typeof t.signInAs>>;
  let base: string;
  beforeAll(async () => {
    t = await createTestApp();
  });
  beforeEach(async () => {
    await t.resetDatabase();
    owner = await t.signInAs('tulaj');
    base = `/projects/${(await owner.post('/projects').send({ name: 'Ház' })).body.id}`;
  });
  afterAll(() => t?.app.close());

  const body = (type: CostType, amount: number | string, data: object = {}) => ({
    type,
    amount,
    category: 'LABOR',
    name: 'Tétel',
    date: '2027-01-10',
    ...data,
  });
  const add = async (...args: Parameters<typeof body>) =>
    (await owner.post(`${base}/costs`).send(body(...args)).expect(201)).body;

  it('links payments to commitments and protects the commitment', async () => {
    const commitment = await add('COMMITMENT', '1 000 000');
    const payment = await add('PAYMENT', 300_000, { commitmentId: commitment.id });
    const listed = (await owner.get(`${base}/costs`)).body;
    expect(listed.find((e: { id: string }) => e.id === commitment.id).settled).toBe(300_000);
    expect((await owner.get(`${base}/costs/summary`)).body.total).toEqual({
      planned: 0,
      committed: 1_000_000,
      paid: 300_000,
      expected: 1_000_000,
    });

    const url = `${base}/costs/${commitment.id}`;
    expect((await owner.delete(url)).body.code).toBe('COMMITMENT_HAS_PAYMENTS');
    await owner.put(url).send(body('ESTIMATE', 1)).expect(409);
    await owner.put(url).send(body('COMMITMENT', 5)).expect(200);
    await owner.delete(`${base}/costs/${payment.id}`).expect(204);
    await owner.delete(url).expect(204);
  });

  it('rejects links to anything but a commitment of the same project', async () => {
    const estimate = await add('ESTIMATE', 10);
    await owner
      .post(`${base}/costs`)
      .send(body('PAYMENT', 1, { commitmentId: estimate.id }))
      .expect(400);
    const other = `/projects/${(await owner.post('/projects').send({ name: 'B' })).body.id}`;
    const foreign = (await owner.post(`${other}/costs`).send(body('COMMITMENT', 1))).body;
    const foreignTask = (await owner.post(`${other}/tasks`).send({ title: 'x' })).body;
    for (const data of [{ commitmentId: foreign.id }, { taskId: foreignTask.id }]) {
      await owner.post(`${base}/costs`).send(body('PAYMENT', 1, data)).expect(400);
    }
    await owner.delete(`${base}/costs/${foreign.id}`).expect(404);
  });

  it('drops a leftover commitment link when the entry is not a payment', async () => {
    const commitment = await add('COMMITMENT', 10);
    expect((await add('ESTIMATE', 10, { commitmentId: commitment.id })).commitmentId).toBeNull();
  });

  it.each([0, -5, 1.5, '', 'sok'])('rejects the amount %j', async (amount) => {
    await owner.post(`${base}/costs`).send(body('PAYMENT', amount)).expect(400);
  });

  it('keeps costs when their task is deleted', async () => {
    const task = (await owner.post(`${base}/tasks`).send({ title: 'x' })).body;
    await add('PAYMENT', 10, { taskId: task.id });
    await owner.delete(`${base}/tasks/${task.id}`).expect(204);
    expect((await owner.get(`${base}/costs`)).body).toMatchObject([{ amount: 10, taskId: null }]);
  });

  it('is closed to non-members and viewers', async () => {
    const other = await t.signInAs('idegen');
    await other.get(`${base}/costs`).expect(404);
    await other.get(`${base}/costs/summary`).expect(404);
    const projectId = base.split('/')[2]!;
    await t.prisma.projectMember.create({
      data: { projectId, userId: other.user.id, role: 'VIEWER' },
    });
    await other.post(`${base}/costs`).send(body('PAYMENT', 1)).expect(403);
  });

  it('adds up time entries exactly and shows them in the history', async () => {
    const task = (await owner.post(`${base}/tasks`).send({ title: 'x', estimatedHours: 1 })).body;
    const url = `${base}/tasks/${task.id}/time`;
    await owner.post(url).send({ date: '2027-01-10', hours: '0,1' }).expect(204);
    await owner.post(url).send({ date: '2027-01-11', hours: 0.2 }).expect(204);
    await owner.post(url).send({ date: '2027-01-11', hours: 0 }).expect(400);
    expect((await owner.get(`${base}/tasks`)).body[0].actualHours).toBe(0.3);
    expect((await owner.get(`${base}/costs/summary`)).body).toMatchObject({
      estimatedHours: 1,
      actualHours: 0.3,
    });
    expect((await owner.get(`${base}/activity`)).body[0].changes).toEqual([
      { field: 'actualHours', from: 0.1, to: 0.3 },
    ]);
    const [latest] = (await owner.get(url)).body;
    expect(latest).toMatchObject({ date: '2027-01-11', hours: 0.2, userName: 'tulaj' });
    await owner.delete(`${url}/${latest.id}`).expect(204);
  });
});
