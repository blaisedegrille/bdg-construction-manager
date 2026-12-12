import { Module } from '@nestjs/common';
import { ProjectsModule } from '../projects/projects.module.js';
import { StagesController, TasksController } from './planning.controller.js';
import { StagesService } from './stages.service.js';
import { TasksService } from './tasks.service.js';

@Module({
  imports: [ProjectsModule],
  controllers: [StagesController, TasksController],
  providers: [StagesService, TasksService],
})
export class PlanningModule {}
