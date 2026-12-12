import { Injectable } from '@nestjs/common';
import {
  acceptedExtension,
  type ActivityAction,
  type ActivityChange,
  type DocumentInput,
  documentSchema,
  fileTypes,
  type ProjectDocument,
} from '@bdg/contracts';
import { randomUUID } from 'node:crypto';
import { open } from 'node:fs/promises';
import { ActivityService, diff } from '../activity/activity.service.js';
import { ApiException } from '../common/api-exception.js';
import { ZodPipe } from '../common/zod.pipe.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProjectAccess } from '../projects/project-access.service.js';
import { pathOf, removeFile, storeFile } from './file-store.js';

const include = {
  uploadedBy: { select: { displayName: true } },
  task: { select: { title: true } },
  costEntry: { select: { name: true } },
} satisfies Prisma.DocumentInclude;
type DocumentRow = Prisma.DocumentGetPayload<{ include: typeof include }>;

const toResponse = (row: DocumentRow): ProjectDocument => ({
  id: row.id,
  filename: row.filename,
  size: row.size,
  note: row.note,
  taskId: row.taskId,
  taskTitle: row.task?.title ?? null,
  costEntryId: row.costEntryId,
  costName: row.costEntry?.name ?? null,
  uploadedByName: row.uploadedBy.displayName,
  createdAt: row.createdAt.toISOString(),
});

const inputPipe = new ZodPipe(documentSchema);

@Injectable()
export class DocumentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: ProjectAccess,
    private readonly activity: ActivityService,
  ) {}

  async list(userId: string, projectId: string): Promise<ProjectDocument[]> {
    await this.access.canView(userId, projectId);
    const rows = await this.prisma.document.findMany({
      where: { projectId },
      include,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return rows.map(toResponse);
  }

  /** Takes ownership of the uploaded file: it is either stored or removed. */
  async create(
    userId: string,
    projectId: string,
    file: Express.Multer.File | undefined,
    body: unknown,
  ): Promise<ProjectDocument> {
    if (!file) throw new ApiException('VALIDATION');
    const id = randomUUID();
    try {
      const input = inputPipe.transform(body);
      // Multipart headers arrive as latin1; browsers send UTF-8.
      const filename = cleanFilename(Buffer.from(file.originalname, 'latin1').toString('utf8'));
      if (!acceptedExtension(filename)) throw new ApiException('FILE_TYPE');
      await this.checkReferences(projectId, input);
      await storeFile(file.path, projectId, id);
      return await this.prisma.$transaction(async (tx) => {
        const row = await tx.document.create({
          data: { ...input, id, projectId, filename, size: file.size, uploadedById: userId },
          include,
        });
        await this.record(tx, userId, row, 'CREATED');
        return toResponse(row);
      });
    } catch (error) {
      await Promise.all([removeFile(file.path), removeFile(pathOf(projectId, id))]);
      throw error;
    }
  }

  async update(
    userId: string,
    projectId: string,
    id: string,
    input: DocumentInput,
  ): Promise<ProjectDocument> {
    await this.access.canEdit(userId, projectId);
    const before = await this.find(projectId, id);
    await this.checkReferences(projectId, input);
    return this.prisma.$transaction(async (tx) => {
      const row = await tx.document.update({ where: { id }, data: input, include });
      await this.record(tx, userId, row, 'UPDATED', diff(toResponse(before), toResponse(row)));
      return toResponse(row);
    });
  }

  async remove(userId: string, projectId: string, id: string): Promise<void> {
    await this.access.canEdit(userId, projectId);
    const row = await this.find(projectId, id);
    await this.prisma.$transaction(async (tx) => {
      await tx.document.delete({ where: { id } });
      await this.record(tx, userId, row, 'DELETED');
    });
    // Only after the commit: a leftover file is harmless, a missing one is not.
    await removeFile(pathOf(projectId, id));
  }

  async content(userId: string, projectId: string, id: string) {
    await this.access.canView(userId, projectId);
    const { filename } = await this.find(projectId, id);
    // Opening before responding turns a missing file into a 404 instead of a broken download.
    const handle = await open(pathOf(projectId, id)).catch(() => {
      throw new ApiException('NOT_FOUND');
    });
    const extension = acceptedExtension(filename);
    return {
      stream: handle.createReadStream(),
      type: (extension && fileTypes[extension]) || 'application/octet-stream',
      filename,
    };
  }

  private async find(projectId: string, id: string): Promise<DocumentRow> {
    const row = await this.prisma.document.findFirst({ where: { id, projectId }, include });
    if (!row) throw new ApiException('NOT_FOUND');
    return row;
  }

  private async checkReferences(projectId: string, { taskId, costEntryId }: DocumentInput) {
    const found = [
      !taskId || (await this.prisma.task.count({ where: { id: taskId, projectId } })),
      !costEntryId || (await this.prisma.costEntry.count({ where: { id: costEntryId, projectId } })),
    ];
    if (found.includes(0)) throw new ApiException('INVALID_REFERENCE');
  }

  private record(
    tx: Prisma.TransactionClient,
    userId: string,
    { projectId, id, filename }: DocumentRow,
    action: ActivityAction,
    changes?: ActivityChange[],
  ) {
    return this.activity.record(tx, {
      projectId,
      userId,
      entity: 'DOCUMENT',
      entityId: id,
      label: filename,
      action,
      changes,
    });
  }
}

/** Drops any path and the characters that Windows forbids; keeps the extension when shortening. */
function cleanFilename(name: string): string {
  const base = (name.split(/[/\\]/).pop() ?? '')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f-\u009f‪-‮⁦-⁩<>:"|?*]/g, '_')
    .trim()
    .normalize('NFC');
  if (base.length <= 200) return base;
  const extension = /\.[^.]{1,10}$/.exec(base)?.[0] ?? '';
  return base.slice(0, 200 - extension.length) + extension;
}
