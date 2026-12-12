import { Injectable } from '@nestjs/common';
import type { ChecklistItem, Task, TaskInput, TaskStatus } from '@bdg/contracts';
import { ApiException } from '../common/api-exception.js';
import { fromDate, toDate } from '../common/dates.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProjectAccess } from '../projects/project-access.service.js';

const include = {
  member: { select: { user: { select: { displayName: true } } } },
  contractor: { select: { name: true } },
} satisfies Prisma.TaskInclude;
type TaskRow = Prisma.TaskGetPayload<{ include: typeof include }>;

const toResponse = (row: TaskRow): Task => ({
  id: row.id,
  title: row.title,
  description: row.description,
  stageId: row.stageId,
  status: row.status,
  priority: row.priority,
  assignee: row.memberId
    ? `member:${row.memberId}`
    : row.contractorId && `contractor:${row.contractorId}`,
  assigneeName: row.member?.user.displayName ?? row.contractor?.name ?? null,
  startDate: fromDate(row.startDate),
  dueDate: fromDate(row.dueDate),
  estimatedHours: row.estimatedHours?.toNumber() ?? null,
  plannedCost: row.plannedCost,
  checklist: row.checklist as unknown as ChecklistItem[],
  completedAt: row.completedAt?.toISOString() ?? null,
});

@Injectable()
export class TasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: ProjectAccess,
  ) {}

  async list(userId: string, projectId: string): Promise<Task[]> {
    await this.access.canView(userId, projectId);
    const rows = await this.prisma.task.findMany({
      where: { projectId },
      include,
      orderBy: [{ dueDate: { sort: 'asc', nulls: 'last' } }, { createdAt: 'asc' }],
    });
    return rows.map(toResponse);
  }

  async create(userId: string, projectId: string, input: TaskInput): Promise<Task> {
    await this.access.canEdit(userId, projectId);
    const data = await this.toRow(projectId, input);
    return toResponse(
      await this.prisma.task.create({
        data: { ...data, projectId, completedAt: completion(input.status) },
        include,
      }),
    );
  }

  async update(userId: string, projectId: string, id: string, input: TaskInput): Promise<Task> {
    await this.access.canEdit(userId, projectId);
    const current = await this.find(projectId, id);
    const data = await this.toRow(projectId, input);
    return toResponse(
      await this.prisma.task.update({
        where: { id },
        data: { ...data, completedAt: completion(input.status, current.completedAt) },
        include,
      }),
    );
  }

  async setStatus(userId: string, projectId: string, id: string, status: TaskStatus): Promise<Task> {
    await this.access.canEdit(userId, projectId);
    const current = await this.find(projectId, id);
    return toResponse(
      await this.prisma.task.update({
        where: { id },
        data: { status, completedAt: completion(status, current.completedAt) },
        include,
      }),
    );
  }

  async remove(userId: string, projectId: string, id: string): Promise<void> {
    await this.access.canEdit(userId, projectId);
    await this.find(projectId, id);
    await this.prisma.task.delete({ where: { id } });
  }

  private async find(projectId: string, id: string): Promise<TaskRow> {
    const row = await this.prisma.task.findFirst({ where: { id, projectId }, include });
    if (!row) throw new ApiException('NOT_FOUND');
    return row;
  }

  /** Resolves references and makes sure they belong to the same project. */
  private async toRow(projectId: string, { assignee, ...input }: TaskInput) {
    const [kind, assigneeId = null] = assignee?.split(':') ?? [];
    const memberId = kind === 'member' ? assigneeId : null;
    const contractorId = kind === 'contractor' ? assigneeId : null;
    const [stage, member, contractor] = await Promise.all([
      input.stageId && this.prisma.stage.count({ where: { id: input.stageId, projectId } }),
      memberId && this.prisma.projectMember.count({ where: { id: memberId, projectId } }),
      contractorId && this.prisma.contractor.count({ where: { id: contractorId } }),
    ]);
    if (stage === 0 || member === 0 || contractor === 0) throw new ApiException('INVALID_REFERENCE');
    return {
      ...input,
      memberId,
      contractorId,
      startDate: toDate(input.startDate),
      dueDate: toDate(input.dueDate),
    };
  }
}

/** Keeps the original completion time when a finished task is edited. */
const completion = (status: TaskStatus, previous: Date | null = null) =>
  status === 'DONE' ? (previous ?? new Date()) : null;
