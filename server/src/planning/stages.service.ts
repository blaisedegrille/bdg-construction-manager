import { Injectable } from '@nestjs/common';
import type { Stage, StageInput, StageOrder } from '@bdg/contracts';
import { ApiException } from '../common/api-exception.js';
import { fromDate, toDate } from '../common/dates.js';
import type { Stage as StageRow } from '../generated/prisma/client.js';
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
    const { _max } = await this.prisma.stage.aggregate({
      where: { projectId },
      _max: { position: true },
    });
    const position = (_max.position ?? -1) + 1;
    return toResponse(
      await this.prisma.stage.create({ data: { ...toRow(input), projectId, position } }),
    );
  }

  async update(userId: string, projectId: string, id: string, input: StageInput): Promise<Stage> {
    await this.access.canEdit(userId, projectId);
    const [row] = await this.prisma.stage.updateManyAndReturn({
      where: { id, projectId },
      data: toRow(input),
    });
    if (!row) throw new ApiException('NOT_FOUND');
    return toResponse(row);
  }

  /** Tasks of a deleted stage stay in the project without a stage. */
  async remove(userId: string, projectId: string, id: string): Promise<void> {
    await this.access.canEdit(userId, projectId);
    const { count } = await this.prisma.stage.deleteMany({ where: { id, projectId } });
    if (count === 0) throw new ApiException('NOT_FOUND');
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
}
