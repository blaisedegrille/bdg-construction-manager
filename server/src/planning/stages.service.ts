import { Injectable } from '@nestjs/common';
import type { ActivityAction, ActivityChange, Stage, StageInput, StageOrder } from '@bdg/contracts';
import { ActivityService, diff } from '../activity/activity.service.js';
import { ApiException } from '../common/api-exception.js';
import { fromDate, toDate } from '../common/dates.js';
import type { Prisma, Stage as StageRow } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProjectAccess } from '../projects/project-access.service.js';

const toResponse = ({ id, name, startDate, endDate }: StageRow): Stage => ({
  id,
  name,
  startDate: fromDate(startDate),
  endDate: fromDate(endDate),
});
const toRow = (input: StageInput) => ({
  name: input.name,
  startDate: toDate(input.startDate),
  endDate: toDate(input.endDate),
});

@Injectable()
export class StagesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: ProjectAccess,
    private readonly activity: ActivityService,
  ) {}

  async list(userId: string, projectId: string): Promise<Stage[]> {
    await this.access.canView(userId, projectId);
    const rows = await this.prisma.stage.findMany({
      where: { projectId },
      orderBy: [{ position: 'asc' }, { id: 'asc' }],
    });
    return rows.map(toResponse);
  }

  async create(userId: string, projectId: string, input: StageInput): Promise<Stage> {
    await this.access.canEdit(userId, projectId);
    return this.prisma.$transaction(async (tx) => {
      const { _max } = await tx.stage.aggregate({ where: { projectId }, _max: { position: true } });
      const position = (_max.position ?? -1) + 1;
      const row = await tx.stage.create({ data: { ...toRow(input), projectId, position } });
      await this.record(tx, userId, row, 'CREATED');
      return toResponse(row);
    });
  }

  async update(userId: string, projectId: string, id: string, input: StageInput): Promise<Stage> {
    await this.access.canEdit(userId, projectId);
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.stage.findFirst({ where: { id, projectId } });
      if (!before) throw new ApiException('NOT_FOUND');
      const row = await tx.stage.update({ where: { id }, data: toRow(input) });
      const after = toResponse(row);
      await this.record(tx, userId, row, 'UPDATED', diff(toResponse(before), after));
      return after;
    });
  }

  /** Tasks of a deleted stage stay in the project without a stage. */
  async remove(userId: string, projectId: string, id: string): Promise<void> {
    await this.access.canEdit(userId, projectId);
    await this.prisma.$transaction(async (tx) => {
      const row = await tx.stage.findFirst({ where: { id, projectId } });
      if (!row) throw new ApiException('NOT_FOUND');
      await tx.stage.delete({ where: { id } });
      await this.record(tx, userId, row, 'DELETED');
    });
  }

  async reorder(userId: string, projectId: string, { ids }: StageOrder): Promise<Stage[]> {
    await this.access.canEdit(userId, projectId);
    const existing = await this.prisma.stage.findMany({ where: { projectId }, select: { id: true } });
    const complete =
      ids.length === existing.length && new Set(ids).size === ids.length &&
      existing.every(({ id }) => ids.includes(id));
    if (!complete) throw new ApiException('INVALID_REFERENCE');
    await this.prisma.$transaction(
      ids.map((id, position) => this.prisma.stage.update({ where: { id }, data: { position } })),
    );
    return this.list(userId, projectId);
  }

  private record(
    tx: Prisma.TransactionClient,
    userId: string,
    { projectId, id, name }: StageRow,
    action: ActivityAction,
    changes?: ActivityChange[],
  ) {
    return this.activity.record(tx, {
      projectId,
      userId,
      entity: 'STAGE',
      entityId: id,
      label: name,
      action,
      changes,
    });
  }
}
