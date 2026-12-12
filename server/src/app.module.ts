import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module.js';
import { ContractorsController } from './contractors/contractors.controller.js';
import { CostsController } from './costs/costs.controller.js';
import { CostsService } from './costs/costs.service.js';
import { DocumentsController } from './documents/documents.controller.js';
import { DocumentsService } from './documents/documents.service.js';
import { ExportController } from './export/export.controller.js';
import { HealthController } from './health/health.controller.js';
import { OverviewController } from './overview/overview.controller.js';
import { OverviewService } from './overview/overview.service.js';
import { PlanningModule } from './planning/planning.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { ProjectAccessModule } from './projects/project-access.module.js';
import { ProjectsModule } from './projects/projects.module.js';

@Module({
  imports: [PrismaModule, AuthModule, ProjectAccessModule, ProjectsModule, PlanningModule],
  controllers: [
    HealthController,
    ContractorsController,
    CostsController,
    DocumentsController,
    ExportController,
    OverviewController,
  ],
  providers: [OverviewService, CostsService, DocumentsService],
})
export class AppModule {}
