import { Controller, Get, Header, Param, StreamableFile } from '@nestjs/common';
import type { CostCategory, CostType, CurrentUser, TaskStatus } from '@bdg/contracts';
import { User } from '../auth/auth.guard.js';
import { contentDisposition } from '../common/content-disposition.js';
import { uuid } from '../common/zod.pipe.js';
import { CostsService } from '../costs/costs.service.js';
import { DocumentsService } from '../documents/documents.service.js';
import { MilestonesService } from '../planning/milestones.service.js';
import { StagesService } from '../planning/stages.service.js';
import { TasksService } from '../planning/tasks.service.js';
import { ProjectsService } from '../projects/projects.service.js';
import { toCsv } from './csv.js';

// File content for the owner, so Hungarian like the UI.
const statusNames: Record<TaskStatus, string> = {
  TODO: 'Teendő',
  IN_PROGRESS: 'Folyamatban',
  BLOCKED: 'Blokkolva',
  DONE: 'Kész',
};
const typeNames: Record<CostType, string> = {
  ESTIMATE: 'Becslés',
  COMMITMENT: 'Vállalás',
  PAYMENT: 'Kifizetés',
};
const categoryNames: Record<CostCategory, string> = {
  MATERIAL: 'Anyag',
  LABOR: 'Munkadíj',
  PERMIT: 'Engedély',
  DELIVERY: 'Szállítás',
  OTHER: 'Egyéb',
};

const file = (content: string, type: string, name: string) =>
  new StreamableFile(Buffer.from(content), { type, disposition: contentDisposition(name) });

/** Each service checks access itself. */
@Controller('projects/:projectId/export')
export class ExportController {
  constructor(
    private readonly projects: ProjectsService,
    private readonly stages: StagesService,
    private readonly tasks: TasksService,
    private readonly milestones: MilestonesService,
    private readonly costs: CostsService,
    private readonly documents: DocumentsService,
  ) {}

  /** Everything recorded about the project, except the contents of its documents. */
  @Header('Cache-Control', 'no-store')
  @Get('project.json')
  async json(@User() { id }: CurrentUser, @Param('projectId', uuid) projectId: string) {
    const project = await this.projects.get(id, projectId);
    const [stages, tasks, milestones, costs, documents] = await Promise.all([
      this.stages.list(id, projectId),
      this.tasks.list(id, projectId),
      this.milestones.list(id, projectId),
      this.costs.list(id, projectId),
      this.documents.list(id, projectId),
    ]);
    const tasksWithDetails = [];
    for (const task of tasks) {
      tasksWithDetails.push({
        ...task,
        comments: await this.tasks.comments(id, projectId, task.id),
        timeEntries: await this.tasks.timeEntries(id, projectId, task.id),
      });
    }
    const data = {
      exportedAt: new Date().toISOString(),
      project,
      stages,
      tasks: tasksWithDetails,
      milestones,
      costs,
      documents,
    };
    return file(JSON.stringify(data, null, 2), 'application/json', `${project.name}.json`);
  }

  @Header('Cache-Control', 'no-store')
  @Get('tasks.csv')
  async tasksCsv(@User() { id }: CurrentUser, @Param('projectId', uuid) projectId: string) {
    const project = await this.projects.get(id, projectId);
    const stages = await this.stages.list(id, projectId);
    const tasks = await this.tasks.list(id, projectId);
    const csv = toCsv(
      [
        'Megnevezés',
        'Szakasz',
        'Állapot',
        'Felelős',
        'Kezdés',
        'Határidő',
        'Becsült óra',
        'Ráfordított óra',
        'Tervezett költség',
      ],
      tasks.map((task) => [
        task.title,
        stages.find((stage) => stage.id === task.stageId)?.name ?? null,
        statusNames[task.status],
        task.assigneeName,
        task.startDate,
        task.dueDate,
        task.estimatedHours,
        task.actualHours,
        task.plannedCost,
      ]),
    );
    return file(csv, 'text/csv; charset=utf-8', `${project.name} - feladatok.csv`);
  }

  @Header('Cache-Control', 'no-store')
  @Get('costs.csv')
  async costsCsv(@User() { id }: CurrentUser, @Param('projectId', uuid) projectId: string) {
    const project = await this.projects.get(id, projectId);
    const costs = await this.costs.list(id, projectId);
    const csv = toCsv(
      [
        'Dátum',
        'Megnevezés',
        'Típus',
        'Kategória',
        'Bruttó összeg',
        'Pénznem',
        'Kivitelező',
        'Beszállító',
        'Feladat',
        'Megjegyzés',
      ],
      costs.map((cost) => [
        cost.date,
        cost.name,
        typeNames[cost.type],
        categoryNames[cost.category],
        cost.amount,
        project.currency,
        cost.contractorName,
        cost.vendor,
        cost.taskTitle,
        cost.note,
      ]),
    );
    return file(csv, 'text/csv; charset=utf-8', `${project.name} - költségek.csv`);
  }
}
