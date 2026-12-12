import { Injectable } from '@nestjs/common';
import type {
  Project,
  ProjectInput,
  ProjectMember,
  ProjectQuery,
  ProjectRole,
} from '@bdg/contracts';
import { fromDate, toDate } from '../common/dates.js';
import type { Project as ProjectRow } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProjectAccess } from './project-access.service.js';

const toResponse = (row: ProjectRow, role: ProjectRole): Project => ({
  id: row.id,
  name: row.name,
  type: row.type,
  location: row.location,
  description: row.description,
  status: row.status,
  startDate: fromDate(row.startDate),
  endDate: fromDate(row.endDate),
  budget: row.budget,
  currency: row.currency,
  archivedAt: row.archivedAt?.toISOString() ?? null,
  role,
});

const toRow = (input: ProjectInput) => ({
  ...input,
  startDate: toDate(input.startDate),
  endDate: toDate(input.endDate),
});

@Injectable()
export class ProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: ProjectAccess,
  ) {}

  async list(userId: string, { q, archived }: ProjectQuery): Promise<Project[]> {
    // Prisma passes LIKE wildcards through; the user means them literally.
    const contains = { contains: q.replace(/[\\%_]/g, '\\$&'), mode: 'insensitive' as const };
    const rows = await this.prisma.projectMember.findMany({
      where: {
        userId,
        project: {
          archivedAt: archived === 'true' ? { not: null } : null,
          ...(q && {
            OR: [
              { name: contains },
              { location: contains },
              { type: contains },
              { description: contains },
            ],
          }),
        },
      },
      include: { project: true },
      orderBy: { project: { name: 'asc' } },
    });
    return rows.map(({ project, role }) => toResponse(project, role));
  }

  async get(userId: string, id: string): Promise<Project> {
    const role = await this.access.canView(userId, id);
    return toResponse(await this.prisma.project.findUniqueOrThrow({ where: { id } }), role);
  }

  async create(userId: string, input: ProjectInput): Promise<Project> {
    const row = await this.prisma.project.create({
      data: {
        ...toRow(input),
        createdById: userId,
        members: { create: { userId, role: 'OWNER' } },
      },
    });
    return toResponse(row, 'OWNER');
  }

  async update(userId: string, id: string, input: ProjectInput): Promise<Project> {
    await this.access.canEdit(userId, id);
    await this.prisma.project.update({ where: { id }, data: toRow(input) });
    return this.get(userId, id);
  }

  async setArchived(userId: string, id: string, archived: boolean): Promise<Project> {
    await this.access.isOwner(userId, id);
    const archivedAt = archived ? new Date() : null;
    await this.prisma.project.update({ where: { id }, data: { archivedAt } });
    return this.get(userId, id);
  }

  async members(userId: string, projectId: string): Promise<ProjectMember[]> {
    await this.access.canView(userId, projectId);
    const rows = await this.prisma.projectMember.findMany({
      where: { projectId },
      include: { user: { select: { displayName: true } } },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map(({ id, role, user }) => ({ id, role, displayName: user.displayName }));
  }
}
