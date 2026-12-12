import { Injectable } from '@nestjs/common';
import type { Overview, OverviewItem } from '@bdg/contracts';
import { ActivityService } from '../activity/activity.service.js';
import { fromDate } from '../common/dates.js';
import { PrismaService } from '../prisma/prisma.service.js';

const UPCOMING_DAYS = 14;
const DAY_MS = 86_400_000;

@Injectable()
export class OverviewService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ActivityService,
  ) {}

  /** Covers the user's projects that are not archived. */
  async get(userId: string, todayText: string): Promise<Overview> {
    const today = new Date(todayText);
    const horizon = new Date(today.getTime() + UPCOMING_DAYS * DAY_MS);
    const project = { archivedAt: null, members: { some: { userId } } };
    const named = { project: { select: { name: true } } };

    const [projects, counts, tasks, milestones, activity] = await Promise.all([
      this.prisma.project.findMany({
        where: project,
        select: { id: true, name: true, status: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.task.groupBy({ by: ['projectId', 'status'], where: { project }, _count: true }),
      this.prisma.task.findMany({
        where: { project, status: { not: 'DONE' }, dueDate: { lte: horizon } },
        include: named,
      }),
      this.prisma.milestone.findMany({
        where: { project, completedAt: null, targetDate: { lte: horizon } },
        include: named,
      }),
      this.activity.list({ project }, 15),
    ]);

    const items: OverviewItem[] = [
      ...tasks.map((row) => ({
        kind: 'TASK' as const,
        id: row.id,
        projectId: row.projectId,
        projectName: row.project.name,
        label: row.title,
        // The query only returns tasks that have a due date.
        date: fromDate(row.dueDate!),
      })),
      ...milestones.map((row) => ({
        kind: 'MILESTONE' as const,
        id: row.id,
        projectId: row.projectId,
        projectName: row.project.name,
        label: row.name,
        date: fromDate(row.targetDate),
      })),
    ].sort((a, b) => a.date.localeCompare(b.date));
    const overdue = items.filter(({ date }) => date < todayText);

    return {
      projects: projects.map((row) => {
        const own = counts.filter(({ projectId }) => projectId === row.id);
        return {
          ...row,
          taskCount: own.reduce((sum, { _count }) => sum + _count, 0),
          doneCount: own.find(({ status }) => status === 'DONE')?._count ?? 0,
          overdueCount: overdue.filter(({ projectId }) => projectId === row.id).length,
        };
      }),
      overdue,
      upcoming: items.filter(({ date }) => date >= todayText),
      activity,
    };
  }
}
