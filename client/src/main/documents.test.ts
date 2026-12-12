// @vitest-environment node
import { tmpdir } from 'node:os';
import { beforeEach, expect, it, vi } from 'vitest';

const openPath = vi.hoisted(() => vi.fn<(path: string) => Promise<string>>(async () => ''));
vi.mock('electron', () => ({ app: { getPath: () => tmpdir() }, shell: { openPath } }));

import { clearOpenedDocuments, openDocument } from './documents';

beforeEach(() => openPath.mockClear());
const content = new ArrayBuffer(3);

it('opens an accepted document from a private copy', async () => {
  expect(await openDocument({ filename: 'Számla.pdf', content })).toBe(true);
  expect(openPath.mock.calls[0]?.[0]).toMatch(/bdg-documents-.*Számla\.pdf$/);
  await clearOpenedDocuments();
});

it.each([
  { filename: 'run.sh', content },
  { filename: 'app.desktop', content },
  { filename: '../x.pdf', content },
  { filename: '/etc/x.pdf', content },
  { filename: 'x.pdf', content: '/etc/passwd' },
  undefined,
])('refuses %j', async (argument) => {
  await expect(openDocument(argument)).rejects.toThrow('Invalid document');
  expect(openPath).not.toHaveBeenCalled();
});
