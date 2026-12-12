import { Injectable } from '@nestjs/common';
import type { ActivityAction, ActivityChange, Milestone, MilestoneInput } from '@bdg/contracts';
import { ActivityService, diff } from '../activity/activity.service.js';
import { ApiException } from '../common/api-exception.js';
import { fromDate } from '../common/dates.js';
import type { Milestone as MilestoneRow, Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProjectAccess } from '../projects/project-access.service.js';

const toResponse = (row: MilestoneRow): Milestone => ({
  id: row.id,
  name: row.name,
  note: row.note,
  targetDate: fromDate(row.targetDate),
  completed: row.completedAt !== null,
  completedAt: row.completedAt?.toISOString() ?? null,
});

const toRow = ({ completed, targetDate, ...input }: MilestoneInput, previous?: Date | null) => ({
  ...input,
  targetDate: new Date(targetDate),
  completedAt: completed ? (previous ?? new Date()) : null,
});

@Injectable()
export class MilestonesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: ProjectAccess,
    private readonly activity: ActivityService,
  ) {}

  async list(userId: string, projectId: string): Promise<Milestone[]> {
    await this.access.canView(userId, projectId);
    const rows = await this.prisma.milestone.findMany({
      where: { projectId },
      orderBy: [{ targetDate: 'asc' }, { id: 'asc' }],
    });
    return rows.map(toResponse);
  }

  async create(userId: string, projectId: string, input: MilestoneInput): Promise<Milestone> {
    await this.access.canEdit(userId, projectId);
    return this.prisma.$transaction(async (tx) => {
      const row = await tx.milestone.create({ data: { ...toRow(input), projectId } });
      await this.record(tx, userId, row, 'CREATED');
      return toResponse(row);
    });
  }

  async update(
    userId: string,
    projectId: string,
    id: string,
    input: MilestoneInput,
  ): Promise<Milestone> {
    await this.access.canEdit(userId, projectId);
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.milestone.findFirst({ where: { id, projectId } });
      if (!before) throw new ApiException('NOT_FOUND');
      const row = await tx.milestone.update({
        where: { id },
        data: toRow(input, before.completedAt),
      });
      const after = toResponse(row);
      await this.record(tx, userId, row, 'UPDATED', diff(toResponse(before), after));
      return after;
    });
  }

  async remove(userId: string, projectId: string, id: string): Promise<void> {
    await this.access.canEdit(userId, projectId);
    await this.prisma.$transaction(async (tx) => {
      const row = await tx.milestone.findFirst({ where: { id, projectId } });
      if (!row) throw new ApiException('NOT_FOUND');
      await tx.milestone.delete({ where: { id } });
      await this.record(tx, userId, row, 'DELETED');
    });
  }

  private record(
    tx: Prisma.TransactionClient,
    userId: string,
    { projectId, id, name }: MilestoneRow,
    action: ActivityAction,
    changes?: ActivityChange[],
  ) {
    return this.activity.record(tx, {
      projectId,
      userId,
      entity: 'MILESTONE',
      entityId: id,
      label: name,
      action,
      changes,
    });
  }
}
