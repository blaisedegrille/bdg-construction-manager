import { MAX_FILE_BYTES } from '@bdg/contracts';
import { existsSync, readdirSync, rmSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { incomingDir, pathOf } from '../src/documents/file-store.js';
import { env } from '../src/env.js';
import { toCsv } from '../src/export/csv.js';
import { createTestApp } from './helpers.js';

let t: Awaited<ReturnType<typeof createTestApp>>;
type Client = Awaited<ReturnType<typeof t.signInAs>>;
let owner: Client;
let stranger: Client;
let projectId: string;
let base: string;

beforeAll(async () => {
  rmSync(env.DATA_DIR, { recursive: true, force: true });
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

const upload = (name: string, content: string | Buffer = 'tartalom', client = owner) =>
  client.post(`${base}/documents`).attach('file', Buffer.from(content), name);
const leftovers = () => readdirSync(incomingDir);

describe('documents', () => {
  it('returns exactly what was uploaded, under its Hungarian name', async () => {
    const bytes = Buffer.from([0, 255, 13, 10, 128]);
    const { body } = await upload('Őszi árajánlat.PDF', bytes).expect(201);
    expect(body).toMatchObject({ filename: 'Őszi árajánlat.PDF', size: 5, uploadedByName: 'tulaj' });

    const response = await owner.get(`${base}/documents/${body.id}/content`).buffer(true).expect(200);
    expect(response.body).toEqual(bytes);
    expect(response.headers['content-type']).toBe('application/pdf');
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['content-disposition']).toBe(
      `attachment; filename*=UTF-8''${encodeURIComponent('Őszi árajánlat.PDF')}`,
    );
    expect(leftovers()).toEqual([]);
  });

  it('never uses the given name as a path', async () => {
    const { body } = await upload('..\\..\\evil:name.txt').expect(201);
    expect(body.filename).toBe('evil_name.txt');
    expect(existsSync(pathOf(projectId, body.id))).toBe(true);
  });

  it.each(['virus.exe', 'page.html', 'image.svg', 'macro.xlsm', 'nincs-kiterjesztes', '.pdf.sh'])(
    'refuses %s and keeps nothing',
    async (name) => {
      const response = await upload(name);
      expect([response.status, response.body.code]).toEqual([415, 'FILE_TYPE']);
      expect(leftovers()).toEqual([]);
    },
  );

  it('refuses files over the limit', async () => {
    await upload('nagy.pdf', Buffer.alloc(MAX_FILE_BYTES + 1)).expect(413);
    expect(leftovers()).toEqual([]);
  });

  it('links to tasks and costs of the same project only', async () => {
    const task = (await owner.post(`${base}/tasks`).send({ title: 'Festés' })).body;
    const { body } = await upload('a.pdf').field('taskId', task.id).field('note', 'Ajánlat');
    expect(body).toMatchObject({ taskTitle: 'Festés', note: 'Ajánlat' });

    const other = `/projects/${(await owner.post('/projects').send({ name: 'B' })).body.id}`;
    const foreign = (await owner.post(`${other}/tasks`).send({ title: 'x' })).body;
    await upload('b.pdf').field('taskId', foreign.id).expect(400);
    await owner.put(`${base}/documents/${body.id}`).send({ taskId: foreign.id }).expect(400);
    await owner.get(`${other}/documents/${body.id}/content`).expect(404);
    expect(leftovers()).toEqual([]);

    const updated = await owner.put(`${base}/documents/${body.id}`).send({ note: 'Új' }).expect(200);
    expect(updated.body).toMatchObject({ note: 'Új', taskId: null });
  });

  it('deletes the stored file with the document', async () => {
    const { body } = await upload('a.pdf');
    await owner.delete(`${base}/documents/${body.id}`).expect(204);
    expect(existsSync(pathOf(projectId, body.id))).toBe(false);
    await owner.get(`${base}/documents/${body.id}/content`).expect(404);
  });

  it('is closed to outsiders and read-only for viewers', async () => {
    const { body } = await upload('a.pdf');
    await upload('b.pdf', 'x', stranger).expect(404);
    await stranger.get(`${base}/documents`).expect(404);
    await stranger.get(`${base}/documents/${body.id}/content`).expect(404);
    await t.prisma.projectMember.create({
      data: { projectId, userId: stranger.user.id, role: 'VIEWER' },
    });
    await stranger.get(`${base}/documents/${body.id}/content`).expect(200);
    await upload('b.pdf', 'x', stranger).expect(403);
    await stranger.delete(`${base}/documents/${body.id}`).expect(403);
    expect(leftovers()).toEqual([]);
  });
});

describe('export', () => {
  it('writes CSV for Hungarian Excel and defuses formulas', () => {
    expect(toCsv(['a', 'b'], [['x;"y"', 1.5], ['=1+1', null], ['-5', -5]])).toBe(
      '﻿a;b\r\n"x;""y""";1,5\r\n\'=1+1;\r\n\'-5;-5\r\n',
    );
  });

  it('exports the project for members only', async () => {
    const task = (await owner.post(`${base}/tasks`).send({ title: 'Festés' })).body;
    await owner.post(`${base}/tasks/${task.id}/comments`).send({ body: 'Fehér' });
    await owner.post(`${base}/costs`).send({
      type: 'PAYMENT',
      category: 'MATERIAL',
      name: 'Festék',
      amount: 12_000,
      date: '2027-01-10',
    });
    const json = JSON.parse(
      (await owner.get(`${base}/export/project.json`).buffer(true).expect(200)).text ?? '{}',
    );
    expect(json).toMatchObject({
      project: { name: 'Ház' },
      tasks: [{ title: 'Festés', comments: [{ body: 'Fehér' }] }],
      costs: [{ name: 'Festék' }],
    });
    const csv = await owner.get(`${base}/export/costs.csv`).expect(200);
    expect(csv.text).toContain('2027-01-10;Festék;Kifizetés;Anyag;12000;HUF;;;;');
    expect((await owner.get(`${base}/export/tasks.csv`).expect(200)).text).toContain('Festés;;Teendő');
    for (const name of ['project.json', 'tasks.csv', 'costs.csv']) {
      await stranger.get(`${base}/export/${name}`).expect(404);
    }
  });
});
