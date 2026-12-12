import { Injectable } from '@nestjs/common';
import { type ProjectRole, projectRoles } from '@bdg/contracts';
import { ApiException } from '../common/api-exception.js';
import { PrismaService } from '../prisma/prisma.service.js';

/** The single gate for project-scoped data. Every project route calls it first. */
@Injectable()
export class ProjectAccess {
  constructor(private readonly prisma: PrismaService) {}

  /** Non-members get NOT_FOUND, so they cannot tell that the project exists. */
  async canView(userId: string, projectId: string): Promise<ProjectRole> {
    return (await this.membership(userId, projectId)).role;
  }

  /** Archived projects are read-only. */
  async canEdit(userId: string, projectId: string): Promise<void> {
    const { role, project } = await this.membership(userId, projectId);
    this.requireRole(role, 'EDITOR');
    if (project.archivedAt) throw new ApiException('PROJECT_ARCHIVED');
  }

  async isOwner(userId: string, projectId: string): Promise<void> {
    this.requireRole((await this.membership(userId, projectId)).role, 'OWNER');
  }

  private requireRole(role: ProjectRole, minimum: ProjectRole) {
    if (projectRoles.indexOf(role) < projectRoles.indexOf(minimum)) {
      throw new ApiException('FORBIDDEN');
    }
  }

  private async membership(userId: string, projectId: string) {
    const membership = await this.prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId } },
      select: { role: true, project: { select: { archivedAt: true } } },
    });
    if (!membership) throw new ApiException('NOT_FOUND');
    return membership;
  }
}
