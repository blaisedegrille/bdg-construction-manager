import { Module } from '@nestjs/common';
import { MilestonesService } from './milestones.service.js';
import { MilestonesController, StagesController, TasksController } from './planning.controller.js';
import { StagesService } from './stages.service.js';
import { TasksService } from './tasks.service.js';

@Module({
  controllers: [StagesController, TasksController, MilestonesController],
  providers: [StagesService, TasksService, MilestonesService],
  exports: [StagesService, TasksService, MilestonesService],
})
export class PlanningModule {}
