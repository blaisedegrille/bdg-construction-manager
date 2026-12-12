import { Injectable } from '@nestjs/common';
import type { Activity, ActivityAction, ActivityChange, ActivityEntity } from '@bdg/contracts';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProjectAccess } from '../projects/project-access.service.js';

const include = {
  user: { select: { displayName: true } },
  project: { select: { name: true, currency: true } },
} satisfies Prisma.ActivityInclude;

/** Recorded without values: too long, structured, or an id that means nothing to a reader. */
const OPAQUE = new Set([
  'description',
  'note',
  'checklist',
  'stageId',
  'prerequisiteIds',
  'commitmentId',
]);
/** Covered by another field, or not chosen by the user. */
const IGNORED = new Set(['assignee', 'completedAt', 'taskId', 'contractorId', 'costEntryId', 'settled']);

/** Lists what differs between two API representations of the same record. */
export function diff<T extends object>(before: T, after: T): ActivityChange[] {
  return (Object.keys(after) as (keyof T & string)[])
    .filter(
      (key) => !IGNORED.has(key) && JSON.stringify(before[key]) !== JSON.stringify(after[key]),
    )
    .map((field) =>
      OPAQUE.has(field)
        ? { field }
        : ({ field, from: before[field], to: after[field] } as ActivityChange),
    );
}

interface Entry {
  projectId: string;
  userId: string;
  entity: ActivityEntity;
  entityId: string;
  label: string;
  action: ActivityAction;
  changes?: ActivityChange[];
}

@Injectable()
export class ActivityService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: ProjectAccess,
  ) {}

  /** Takes the caller's transaction, so a change and its history are saved together. */
  async record(tx: Prisma.TransactionClient, { changes = [], ...entry }: Entry): Promise<void> {
    if (entry.action === 'UPDATED' && changes.length === 0) return;
    await tx.activity.create({
      data: { ...entry, changes: changes as unknown as Prisma.InputJsonArray },
    });
  }

  async listForProject(userId: string, projectId: string): Promise<Activity[]> {
    await this.access.canView(userId, projectId);
    return this.list({ projectId }, 100);
  }

  async list(where: Prisma.ActivityWhereInput, take: number): Promise<Activity[]> {
    const rows = await this.prisma.activity.findMany({
      where,
      include,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take,
    });
    return rows.map(({ user, project, createdAt, ...row }) => ({
      id: row.id,
      projectId: row.projectId,
      projectName: project.name,
      currency: project.currency,
      userName: user.displayName,
      entity: row.entity as ActivityEntity,
      entityId: row.entityId,
      label: row.label,
      action: row.action as ActivityAction,
      changes: row.changes as unknown as ActivityChange[],
      createdAt: createdAt.toISOString(),
    }));
  }
}
