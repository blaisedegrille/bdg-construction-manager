import { Injectable } from '@nestjs/common';
import type {
  ActivityAction,
  ActivityChange,
  CostEntry,
  CostEntryInput,
  CostSummary,
} from '@bdg/contracts';
import { ActivityService, diff } from '../activity/activity.service.js';
import { ApiException } from '../common/api-exception.js';
import { fromDate } from '../common/dates.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProjectAccess } from '../projects/project-access.service.js';
import { summarize } from './summary.js';

const include = {
  task: { select: { title: true } },
  contractor: { select: { name: true } },
  payments: { select: { amount: true } },
} satisfies Prisma.CostEntryInclude;
type CostRow = Prisma.CostEntryGetPayload<{ include: typeof include }>;

const toResponse = (row: CostRow): CostEntry => ({
  id: row.id,
  type: row.type,
  category: row.category,
  name: row.name,
  amount: row.amount,
  date: fromDate(row.date),
  taskId: row.taskId,
  taskTitle: row.task?.title ?? null,
  contractorId: row.contractorId,
  contractorName: row.contractor?.name ?? null,
  vendor: row.vendor,
  note: row.note,
  commitmentId: row.commitmentId,
  settled: row.payments.reduce((sum, { amount }) => sum + amount, 0),
});

@Injectable()
export class CostsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: ProjectAccess,
    private readonly activity: ActivityService,
  ) {}

  async list(userId: string, projectId: string): Promise<CostEntry[]> {
    await this.access.canView(userId, projectId);
    const rows = await this.prisma.costEntry.findMany({
      where: { projectId },
      include,
      orderBy: [{ date: 'desc' }, { id: 'desc' }],
    });
    return rows.map(toResponse);
  }

  async summary(userId: string, projectId: string): Promise<CostSummary> {
    await this.access.canView(userId, projectId);
    const [tasks, entries, stages, time] = await Promise.all([
      this.prisma.task.findMany({ where: { projectId }, orderBy: { createdAt: 'asc' } }),
      this.prisma.costEntry.findMany({ where: { projectId } }),
      this.prisma.stage.findMany({ where: { projectId }, orderBy: { position: 'asc' } }),
      this.prisma.timeEntry.aggregate({ where: { task: { projectId } }, _sum: { hours: true } }),
    ]);
    const estimatedHours = tasks.reduce((sum, t) => sum + (t.estimatedHours?.toNumber() ?? 0), 0);
    return {
      ...summarize(tasks, entries, stages),
      estimatedHours: Math.round(estimatedHours * 100) / 100,
      actualHours: time._sum.hours?.toNumber() ?? 0,
    };
  }

  async create(userId: string, projectId: string, input: CostEntryInput): Promise<CostEntry> {
    await this.access.canEdit(userId, projectId);
    return this.prisma.$transaction(async (tx) => {
      await this.lock(tx, projectId);
      await this.checkReferences(tx, projectId, input);
      const row = await tx.costEntry.create({
        data: { ...input, date: new Date(input.date), projectId },
        include,
      });
      await this.record(tx, userId, row, 'CREATED');
      return toResponse(row);
    });
  }

  async update(
    userId: string,
    projectId: string,
    id: string,
    input: CostEntryInput,
  ): Promise<CostEntry> {
    await this.access.canEdit(userId, projectId);
    return this.prisma.$transaction(async (tx) => {
      await this.lock(tx, projectId);
      const before = await this.find(tx, projectId, id);
      if (input.type !== 'COMMITMENT') this.requireNoPayments(before);
      await this.checkReferences(tx, projectId, input);
      const row = await tx.costEntry.update({
        where: { id },
        data: { ...input, date: new Date(input.date) },
        include,
      });
      await this.record(tx, userId, row, 'UPDATED', diff(toResponse(before), toResponse(row)));
      return toResponse(row);
    });
  }

  async remove(userId: string, projectId: string, id: string): Promise<void> {
    await this.access.canEdit(userId, projectId);
    await this.prisma.$transaction(async (tx) => {
      await this.lock(tx, projectId);
      const row = await this.find(tx, projectId, id);
      this.requireNoPayments(row);
      await tx.costEntry.delete({ where: { id } });
      await this.record(tx, userId, row, 'DELETED');
    });
  }

  /** Keeps a commitment from changing while a payment is being linked to it. */
  private async lock(tx: Prisma.TransactionClient, projectId: string) {
    await tx.$queryRaw`SELECT 1 FROM "Project" WHERE id = ${projectId}::uuid FOR UPDATE`;
  }

  private requireNoPayments(row: CostRow) {
    if (row.payments.length > 0) throw new ApiException('COMMITMENT_HAS_PAYMENTS');
  }

  private async find(tx: Prisma.TransactionClient, projectId: string, id: string) {
    const row = await tx.costEntry.findFirst({ where: { id, projectId }, include });
    if (!row) throw new ApiException('NOT_FOUND');
    return row;
  }

  private async checkReferences(
    tx: Prisma.TransactionClient,
    projectId: string,
    { taskId, contractorId, commitmentId }: CostEntryInput,
  ) {
    const found = [
      !taskId || (await tx.task.count({ where: { id: taskId, projectId } })),
      !contractorId || (await tx.contractor.count({ where: { id: contractorId } })),
      !commitmentId ||
        (await tx.costEntry.count({ where: { id: commitmentId, projectId, type: 'COMMITMENT' } })),
    ];
    if (found.includes(0)) throw new ApiException('INVALID_REFERENCE');
  }

  private record(
    tx: Prisma.TransactionClient,
    userId: string,
    { projectId, id, name }: CostRow,
    action: ActivityAction,
    changes?: ActivityChange[],
  ) {
    return this.activity.record(tx, {
      projectId,
      userId,
      entity: 'COST',
      entityId: id,
      label: name,
      action,
      changes,
    });
  }
}
