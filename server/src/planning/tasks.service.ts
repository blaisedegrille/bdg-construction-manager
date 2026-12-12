import { Injectable } from '@nestjs/common';
import type {
  ActivityAction,
  ActivityChange,
  ChecklistItem,
  Comment,
  Task,
  TaskInput,
  TaskStatus,
  TimeEntry,
  TimeEntryInput,
} from '@bdg/contracts';
import { ActivityService, diff } from '../activity/activity.service.js';
import { ApiException } from '../common/api-exception.js';
import { fromDate, toDate } from '../common/dates.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProjectAccess } from '../projects/project-access.service.js';

const include = {
  member: { select: { user: { select: { displayName: true } } } },
  contractor: { select: { name: true } },
  prerequisites: { select: { prerequisiteId: true }, orderBy: { prerequisiteId: 'asc' } },
  timeEntries: { select: { hours: true } },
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
  prerequisiteIds: row.prerequisites.map(({ prerequisiteId }) => prerequisiteId),
  actualHours: row.timeEntries
    .reduce((sum, { hours }) => sum.plus(hours), new Prisma.Decimal(0))
    .toNumber(),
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
    private readonly activity: ActivityService,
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
    return this.prisma.$transaction(async (tx) => {
      const row = await tx.task.create({
        data: { ...data, projectId, completedAt: completion(input.status) },
        include,
      });
      await this.record(tx, userId, row, 'CREATED');
      return toResponse(row);
    });
  }

  async update(userId: string, projectId: string, id: string, input: TaskInput): Promise<Task> {
    await this.access.canEdit(userId, projectId);
    return this.change(userId, projectId, id, await this.toRow(projectId, input));
  }

  async setStatus(userId: string, projectId: string, id: string, status: TaskStatus): Promise<Task> {
    await this.access.canEdit(userId, projectId);
    return this.change(userId, projectId, id, { status });
  }

  async remove(userId: string, projectId: string, id: string): Promise<void> {
    await this.access.canEdit(userId, projectId);
    await this.prisma.$transaction(async (tx) => {
      const row = await this.find(tx, projectId, id);
      await tx.task.delete({ where: { id } });
      await this.record(tx, userId, row, 'DELETED');
    });
  }

  async setDependencies(
    userId: string,
    projectId: string,
    id: string,
    prerequisiteIds: string[],
  ): Promise<Task> {
    await this.access.canEdit(userId, projectId);
    const wanted = new Set(prerequisiteIds);
    return this.prisma.$transaction(async (tx) => {
      // Two concurrent edits could each be fine alone and form a cycle together.
      await tx.$queryRaw`SELECT 1 FROM "Project" WHERE id = ${projectId}::uuid FOR UPDATE`;
      const before = await this.find(tx, projectId, id);
      const tasks = await tx.task.findMany({
        where: { projectId },
        select: { id: true, prerequisites: { select: { prerequisiteId: true } } },
      });
      const graph = new Map(
        tasks.map((task) => [task.id, task.prerequisites.map((p) => p.prerequisiteId)]),
      );
      if ([...wanted].some((other) => !graph.has(other))) throw new ApiException('INVALID_REFERENCE');
      if (dependsOn(graph, wanted, id)) throw new ApiException('DEPENDENCY_CYCLE');

      await tx.taskDependency.deleteMany({ where: { taskId: id } });
      await tx.taskDependency.createMany({
        data: [...wanted].map((prerequisiteId) => ({ taskId: id, prerequisiteId })),
      });
      const row = await this.find(tx, projectId, id);
      await this.record(tx, userId, row, 'UPDATED', diff(toResponse(before), toResponse(row)));
      return toResponse(row);
    });
  }

  async comments(userId: string, projectId: string, taskId: string): Promise<Comment[]> {
    await this.access.canView(userId, projectId);
    await this.find(this.prisma, projectId, taskId);
    const rows = await this.prisma.comment.findMany({
      where: { taskId },
      include: { user: { select: { displayName: true } } },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map((row) => ({
      id: row.id,
      body: row.body,
      authorName: row.user.displayName,
      createdAt: row.createdAt.toISOString(),
      own: row.userId === userId,
    }));
  }

  async addComment(userId: string, projectId: string, taskId: string, body: string): Promise<void> {
    await this.access.canEdit(userId, projectId);
    await this.prisma.$transaction(async (tx) => {
      const row = await this.find(tx, projectId, taskId);
      await tx.comment.create({ data: { taskId, userId, body } });
      await this.record(tx, userId, row, 'COMMENTED');
    });
  }

  /** Only the author can delete a comment. */
  async removeComment(userId: string, projectId: string, taskId: string, id: string) {
    await this.access.canEdit(userId, projectId);
    const { count } = await this.prisma.comment.deleteMany({
      where: { id, userId, task: { id: taskId, projectId } },
    });
    if (count === 0) throw new ApiException('NOT_FOUND');
  }

  async timeEntries(userId: string, projectId: string, taskId: string): Promise<TimeEntry[]> {
    await this.access.canView(userId, projectId);
    await this.find(this.prisma, projectId, taskId);
    const rows = await this.prisma.timeEntry.findMany({
      where: { taskId },
      include: { user: { select: { displayName: true } } },
      orderBy: [{ date: 'desc' }, { id: 'desc' }],
    });
    return rows.map((row) => ({
      id: row.id,
      date: fromDate(row.date),
      hours: row.hours.toNumber(),
      note: row.note,
      userName: row.user.displayName,
    }));
  }

  async addTime(userId: string, projectId: string, taskId: string, input: TimeEntryInput) {
    await this.access.canEdit(userId, projectId);
    await this.changeTime(userId, projectId, taskId, (tx) =>
      tx.timeEntry.create({ data: { ...input, date: new Date(input.date), taskId, userId } }),
    );
  }

  async removeTime(userId: string, projectId: string, taskId: string, id: string) {
    await this.access.canEdit(userId, projectId);
    await this.changeTime(userId, projectId, taskId, async (tx) => {
      const { count } = await tx.timeEntry.deleteMany({ where: { id, taskId } });
      if (count === 0) throw new ApiException('NOT_FOUND');
    });
  }

  /** The history shows time entries as a change of the task's actual hours. */
  private changeTime(
    userId: string,
    projectId: string,
    taskId: string,
    apply: (tx: Prisma.TransactionClient) => Promise<unknown>,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const before = await this.find(tx, projectId, taskId);
      await apply(tx);
      const after = await this.find(tx, projectId, taskId);
      await this.record(tx, userId, after, 'UPDATED', diff(toResponse(before), toResponse(after)));
    });
  }

  private change(
    userId: string,
    projectId: string,
    id: string,
    data: Prisma.TaskUncheckedUpdateInput & { status: TaskStatus },
  ): Promise<Task> {
    return this.prisma.$transaction(async (tx) => {
      const before = await this.find(tx, projectId, id);
      const row = await tx.task.update({
        where: { id },
        data: { ...data, completedAt: completion(data.status, before.completedAt) },
        include,
      });
      await this.record(tx, userId, row, 'UPDATED', diff(toResponse(before), toResponse(row)));
      return toResponse(row);
    });
  }

  private record(
    tx: Prisma.TransactionClient,
    userId: string,
    { projectId, id, title }: TaskRow,
    action: ActivityAction,
    changes?: ActivityChange[],
  ) {
    return this.activity.record(tx, {
      projectId,
      userId,
      entity: 'TASK',
      entityId: id,
      label: title,
      action,
      changes,
    });
  }

  private async find(
    tx: Prisma.TransactionClient,
    projectId: string,
    id: string,
  ): Promise<TaskRow> {
    const row = await tx.task.findFirst({ where: { id, projectId }, include });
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

/** Whether `target` is among `start` or anything they depend on, directly or not. */
function dependsOn(graph: Map<string, string[]>, start: Iterable<string>, target: string): boolean {
  const seen = new Set(start);
  for (const id of seen) {
    if (id === target) return true;
    // A Set's iteration also visits entries added while it runs.
    for (const next of graph.get(id) ?? []) seen.add(next);
  }
  return false;
}
